import type { SessionSortField, MetaRange, SessionPauseRecord, SessionRecord, ActivityRecord } from "shared/types";
import { sessionFocusMsSql } from "#/shared/db";
import type { SessionJoinedRow, SessionPauseRow, SqlFilter } from "./types";

export const SESSION_SELECT_QUERY = `
  SELECT
    s.id,
    s.activity_id,
    s.title,
    s.description,
    s.started_at,
    s.ended_at,
    CASE
      WHEN s.ended_at IS NOT NULL THEN ${sessionFocusMsSql("s")}
      ELSE 0
    END AS focus_ms,
    a.id AS act_id,
    a.name AS act_name,
    a.icon AS act_icon,
    a.color AS act_color,
    a.description AS act_description,
    a.planned_minutes AS act_planned_minutes,
    CAST(
      COALESCE((
        SELECT SUM(${sessionFocusMsSql("ses")})
        FROM sessions AS ses
        WHERE ses.activity_id = a.id AND ses.ended_at IS NOT NULL
      ), 0) / 60000
      AS INTEGER
    ) AS act_total_minutes,
    a.created_at AS act_created_at
  FROM sessions s
  LEFT JOIN activities a ON s.activity_id = a.id
`;

export const SESSION_SORT_COLUMNS: Record<SessionSortField, string> = {
  startedAt: "s.started_at",
  endedAt: "s.ended_at",
  title: "s.title",
  description: "s.description",
  activity: "a.name",
  duration: "focus_ms",
};

/**
 * Keeps sessions that overlap the requested range. `to` is exclusive, so
 * `from = 29.10.2026`, `to = 13.12.2026` includes the whole 12th.
 */
export function sessionRangeFilter(range: MetaRange | undefined): SqlFilter {
  if (!range) {
    return { where: "", params: {} };
  }

  const clauses: string[] = [];
  const params: Record<string, number> = {};

  if (range.from !== undefined) {
    clauses.push("(s.ended_at IS NULL OR s.ended_at > @rangeFrom)");
    params.rangeFrom = range.from;
  }
  if (range.to !== undefined) {
    clauses.push("s.started_at < @rangeTo");
    params.rangeTo = range.to;
  }

  return {
    where: clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "",
    params,
  };
}

export function mapPauseRow(row: SessionPauseRow): SessionPauseRecord {
  return {
    id: row.id,
    sessionId: row.session_id,
    startedAt: row.started_at,
    endedAt: row.ended_at,
  };
}

export function mapSessionRow(
  row: SessionJoinedRow,
  pauses: SessionPauseRecord[] = [],
): SessionRecord {
  let activity: ActivityRecord | null = null;
  if (row.act_id !== null && row.act_name !== null && row.act_icon !== null) {
    activity = {
      id: row.act_id,
      name: row.act_name,
      icon: row.act_icon,
      ...(row.act_color !== null ? { color: row.act_color } : {}),
      ...(row.act_description !== null
        ? { description: row.act_description }
        : {}),
      ...(row.act_planned_minutes !== null
        ? { plannedMinutes: row.act_planned_minutes }
        : {}),
      ...(row.act_total_minutes !== null
        ? { totalMinutes: row.act_total_minutes }
        : {}),
      ...(row.act_created_at !== null ? { createdAt: row.act_created_at } : {}),
    };
  }

  return {
    id: row.id,
    activity,
    title: row.title,
    ...(row.description !== null ? { description: row.description } : {}),
    startedAt: row.started_at,
    endedAt: row.ended_at,
    pauses,
  };
}

export function isSessionPaused(record: SessionRecord): boolean {
  return record.pauses.some((pause) => pause.endedAt === null);
}
