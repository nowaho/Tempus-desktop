import crypto from "node:crypto";
import type { CreateSessionPauseDto, SessionPauseRecord } from "shared/types";
import { getDb } from "#/shared/db";
import type { OpenPauseRow, SessionPauseRow } from "./types";
import { mapPauseRow } from "./queries";

/**
 * Loads pauses for many sessions in one query. SQLite has a limit on bound
 * parameters, so ids are read in chunks.
 */
export function getPausesBySessionIds(
  sessionIds: readonly string[],
): Map<string, SessionPauseRecord[]> {
  const pausesBySession = new Map<string, SessionPauseRecord[]>();
  if (sessionIds.length === 0) return pausesBySession;

  const db = getDb();
  const chunkSize = 500;

  for (let start = 0; start < sessionIds.length; start += chunkSize) {
    const chunk = sessionIds.slice(start, start + chunkSize);
    const placeholders = chunk.map(() => "?").join(", ");
    const rows = db
      .prepare(
        `SELECT id, session_id, started_at, ended_at
         FROM session_pauses
         WHERE session_id IN (${placeholders})
         ORDER BY started_at ASC, id ASC`,
      )
      .all(...chunk) as SessionPauseRow[];

    for (const row of rows) {
      const list = pausesBySession.get(row.session_id);
      if (list) {
        list.push(mapPauseRow(row));
      } else {
        pausesBySession.set(row.session_id, [mapPauseRow(row)]);
      }
    }
  }

  return pausesBySession;
}

export function insertPauseRows(
  sessionId: string,
  pauses: readonly CreateSessionPauseDto[] | undefined,
): void {
  if (!pauses || pauses.length === 0) return;

  const db = getDb();
  const insert = db.prepare(
    `INSERT INTO session_pauses (id, session_id, started_at, ended_at)
     VALUES (@id, @sessionId, @startedAt, @endedAt)`,
  );

  for (const pause of pauses) {
    const endedAt = pause.endedAt ?? null;
    if (endedAt !== null && endedAt < pause.startedAt) continue;

    insert.run({
      id: crypto.randomUUID(),
      sessionId,
      startedAt: pause.startedAt,
      endedAt,
    });
  }
}

export function getOpenPauses(sessionId: string): OpenPauseRow[] {
  return getDb()
    .prepare(
      `SELECT id, started_at
       FROM session_pauses
       WHERE session_id = ? AND ended_at IS NULL
       ORDER BY started_at ASC`,
    )
    .all(sessionId) as OpenPauseRow[];
}

/** Closes every active pause of the session at `endedAt` (or later). */
export function closeOpenPauses(sessionId: string, endedAt: number): void {
  const openPauses = getOpenPauses(sessionId);
  if (openPauses.length === 0) return;

  const close = getDb().prepare(
    `UPDATE session_pauses SET ended_at = ? WHERE id = ?`,
  );
  for (const pause of openPauses) {
    close.run(Math.max(endedAt, pause.started_at), pause.id);
  }
}

/**
 * Keeps pause intervals aligned with the session start. Start time can be
 * edited through the form, and pauses are stored as absolute timestamps.
 */
export function shiftPauses(sessionId: string, delta: number): void {
  if (delta === 0) return;

  getDb()
    .prepare(
      `UPDATE session_pauses
       SET started_at = started_at + @delta,
           ended_at = CASE WHEN ended_at IS NULL THEN NULL ELSE ended_at + @delta END
       WHERE session_id = @sessionId`,
    )
    .run({ delta, sessionId });
}

export function pausesChanged(
  previous: readonly SessionPauseRecord[],
  next: readonly SessionPauseRecord[],
): boolean {
  if (previous.length !== next.length) return true;
  return previous.some((pause, index) => {
    const other = next[index];
    return (
      pause.id !== other.id ||
      pause.startedAt !== other.startedAt ||
      pause.endedAt !== other.endedAt
    );
  });
}
