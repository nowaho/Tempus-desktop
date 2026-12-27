import crypto from "node:crypto";
import type {
  CreateSessionDto,
  Paged,
  SessionListQuery,
  SessionRecord,
  SessionSortField,
  UpdateSessionDto,
} from "shared/types";
import {
  getDb,
  orderByClause,
  paginatedResult,
  resolveMeta,
} from "#/shared/db";
import { publish } from "#/shared/db/change-emitter";
import { emitAppEvent } from "#/shared/events";
import { DB_CHANNELS } from "shared/ipc/db";

import type { SessionJoinedRow } from "./types";
import {
  SESSION_SELECT_QUERY,
  SESSION_SORT_COLUMNS,
  sessionRangeFilter,
  mapSessionRow,
  isSessionPaused,
} from "./queries";
import {
  getPausesBySessionIds,
  insertPauseRows,
  getOpenPauses,
  closeOpenPauses,
  shiftPauses,
  pausesChanged,
} from "./pauses";

export function getAllSessions(
  query?: SessionListQuery,
): Paged<SessionRecord, SessionSortField> {
  const db = getDb();
  const resolved = resolveMeta(query?.meta, SESSION_SORT_COLUMNS);
  const orderBy = orderByClause(
    resolved.sort,
    SESSION_SORT_COLUMNS,
    "s.started_at DESC",
    "s.id ASC",
  );
  const { where, params } = sessionRangeFilter(resolved.range);

  const total = (
    db
      .prepare(`SELECT COUNT(*) AS count FROM sessions s ${where}`)
      .get(params) as {
      count: number;
    }
  ).count;

  const rows =
    resolved.limit === undefined || resolved.offset === undefined
      ? (db
          .prepare(`${SESSION_SELECT_QUERY} ${where} ${orderBy}`)
          .all(params) as SessionJoinedRow[])
      : (db
          .prepare(
            `${SESSION_SELECT_QUERY} ${where} ${orderBy} LIMIT @limit OFFSET @offset`,
          )
          .all({
            ...params,
            limit: resolved.limit,
            offset: resolved.offset,
          }) as SessionJoinedRow[]);

  const pausesBySession = getPausesBySessionIds(rows.map((row) => row.id));

  return paginatedResult(
    resolved,
    total,
    rows.map((row) => mapSessionRow(row, pausesBySession.get(row.id) ?? [])),
  );
}

export function getActiveSessions(): SessionRecord[] {
  const db = getDb();
  const rows = db
    .prepare(
      `${SESSION_SELECT_QUERY} WHERE s.ended_at IS NULL ORDER BY s.started_at ASC`,
    )
    .all() as SessionJoinedRow[];

  const pausesBySession = getPausesBySessionIds(rows.map((row) => row.id));
  return rows.map((row) =>
    mapSessionRow(row, pausesBySession.get(row.id) ?? []),
  );
}

export function getSessionById(id: string): SessionRecord | null {
  const db = getDb();
  const row = db
    .prepare(`${SESSION_SELECT_QUERY} WHERE s.id = ?`)
    .get(id) as SessionJoinedRow | undefined;
  if (!row) return null;

  const pauses = getPausesBySessionIds([id]).get(id) ?? [];
  return mapSessionRow(row, pauses);
}

export function createSession(dto: CreateSessionDto): SessionRecord {
  const db = getDb();
  const id = dto.id ?? crypto.randomUUID();

  const insertSession = db.transaction(() => {
    db.prepare(
      `INSERT INTO sessions (id, activity_id, title, description, started_at, ended_at)
       VALUES (@id, @activityId, @title, @description, @startedAt, @endedAt)`,
    ).run({
      id,
      activityId: dto.activityId ?? null,
      title: dto.title,
      description: dto.description ?? null,
      startedAt: dto.startedAt,
      endedAt: dto.endedAt ?? null,
    });

    insertPauseRows(id, dto.pauses);
  });

  insertSession();

  const record = getSessionById(id)!;
  publish(DB_CHANNELS.sessions.changed, record);
  if (record.pauses.length > 0) {
    publish(DB_CHANNELS.pauses.changed, record);
  }
  emitAppEvent("session.created", record);
  if (record.endedAt !== null) {
    emitAppEvent("session.completed", record);
  } else if (isSessionPaused(record)) {
    emitAppEvent("session.paused", record);
  }
  return record;
}

export function updateSession(
  id: string,
  dto: UpdateSessionDto,
): SessionRecord | null {
  const existing = getSessionById(id);
  if (!existing) return null;

  const nextStartedAt = dto.startedAt ?? existing.startedAt;
  const startDelta = nextStartedAt - existing.startedAt;
  const nextEndedAt =
    dto.endedAt !== undefined ? dto.endedAt : existing.endedAt;
  const now = Date.now();

  const db = getDb();
  const applyUpdate = db.transaction(() => {
    db.prepare(
      `UPDATE sessions
       SET activity_id = @activityId,
           title = @title,
           description = @description,
           started_at = @startedAt,
           ended_at = @endedAt
       WHERE id = @id`,
    ).run({
      id,
      activityId:
        dto.activityId !== undefined
          ? dto.activityId
          : (existing.activity?.id ?? null),
      title: dto.title ?? existing.title,
      description:
        dto.description !== undefined
          ? dto.description
          : (existing.description ?? null),
      startedAt: nextStartedAt,
      endedAt: nextEndedAt,
    });

    shiftPauses(id, startDelta);

    if (
      dto.pauseAction === "start" &&
      nextEndedAt === null &&
      getOpenPauses(id).length === 0
    ) {
      insertPauseRows(id, [{ startedAt: now }]);
    } else if (dto.pauseAction === "stop") {
      closeOpenPauses(id, existing.endedAt ?? now);
    }

    // Ending a session while paused closes the final pause at its end.
    if (nextEndedAt !== null) {
      closeOpenPauses(id, nextEndedAt);
    }
  });

  applyUpdate();

  const record = getSessionById(id);
  if (record) {
    publish(DB_CHANNELS.sessions.changed, record);
    if (pausesChanged(existing.pauses, record.pauses)) {
      publish(DB_CHANNELS.pauses.changed, record);
    }
    emitAppEvent("session.updated", record);
    if (existing.endedAt === null && record.endedAt !== null) {
      emitAppEvent("session.completed", record);
    } else if (existing.endedAt === null && record.endedAt === null) {
      const wasPaused = isSessionPaused(existing);
      const isPaused = isSessionPaused(record);
      if (!wasPaused && isPaused) {
        emitAppEvent("session.paused", record);
      } else if (wasPaused && !isPaused) {
        emitAppEvent("session.resumed", record);
      }
    }
  }
  return record;
}

export function deleteSession(id: string): boolean {
  const record = getSessionById(id);
  const db = getDb();
  const result = db.prepare("DELETE FROM sessions WHERE id = ?").run(id);
  if (result.changes > 0 && record) {
    publish(DB_CHANNELS.sessions.changed, record);
    if (record.pauses.length > 0) {
      publish(DB_CHANNELS.pauses.changed, record);
    }
    emitAppEvent("session.deleted", record);
  }
  return result.changes > 0;
}
