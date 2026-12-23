import { getAllSessions } from "#/entities/session/model/repository";
import type { SessionRecord } from "shared/types";

/** Focus milliseconds inside [rangeFrom, rangeTo), pauses clipped as well. */
export function calculateFocusMsInRange(
  sessions: readonly SessionRecord[],
  rangeFrom: number,
  rangeTo: number,
): number {
  let total = 0;

  for (const session of sessions) {
    if (session.endedAt === null || session.endedAt <= session.startedAt) {
      continue;
    }

    const start = Math.max(session.startedAt, rangeFrom);
    const end = Math.min(session.endedAt, rangeTo);
    if (end <= start) continue;

    let focus = end - start;
    for (const pause of session.pauses) {
      const pauseEnd = pause.endedAt ?? session.endedAt;
      const clippedStart = Math.max(pause.startedAt, session.startedAt, start);
      const clippedEnd = Math.min(pauseEnd, session.endedAt, end);
      if (clippedEnd > clippedStart) {
        focus -= clippedEnd - clippedStart;
      }
    }

    total += Math.max(0, focus);
  }

  return total;
}

/** Total focus hours for the current local calendar day. */
export function getHoursToday(): number {
  const now = new Date();
  const dayStart = new Date(now);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(dayStart);
  dayEnd.setDate(dayEnd.getDate() + 1);

  const from = dayStart.getTime();
  const to = dayEnd.getTime();
  const sessions = getAllSessions({ meta: { range: { from, to } } }).items;

  return calculateFocusMsInRange(sessions, from, to) / 3_600_000;
}
