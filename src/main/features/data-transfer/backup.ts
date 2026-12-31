import type Database from "better-sqlite3";
import { z } from "zod";

const id = z.string().min(1);
const time = z.int().min(-8640000000000000).max(8640000000000000);
const interval = z.object({ id, started_at: time, ended_at: time })
  .refine(row => row.ended_at >= row.started_at);

const backup = z.object({
  format: z.literal("tempus-v1"),
  activities: z.array(z.object({
    id, name: z.string(), icon: z.string(), color: z.string().nullable(),
    description: z.string().nullable(), planned_minutes: z.number().nullable(),
    created_at: z.string().refine(value => Number.isFinite(Date.parse(value))),
  })),
  sessions: z.array(interval.safeExtend({
    activity_id: id.nullable(), title: z.string(), description: z.string().nullable(),
  })),
  pauses: z.array(interval.safeExtend({ session_id: id })),
});

export function exportData(db: Database.Database, includeSessions: boolean) {
  return db.transaction(() => backup.parse({
    format: "tempus-v1",
    activities: db.prepare("SELECT * FROM activities").all(),
    sessions: includeSessions
      ? db.prepare("SELECT * FROM sessions WHERE ended_at IS NOT NULL").all() : [],
    pauses: includeSessions
      ? db.prepare(`SELECT p.* FROM session_pauses p JOIN sessions s
          ON s.id = p.session_id WHERE s.ended_at IS NOT NULL`).all() : [],
  }))();
}

export function importData(db: Database.Database, input: unknown) {
  const data = backup.parse(input);
  const sessions = new Map(data.sessions.map(row => [row.id, row]));
  if (sessions.size !== data.sessions.length ||
      new Set(data.activities.map(row => row.id)).size !== data.activities.length) {
    throw new Error("Duplicate records in backup");
  }

  return db.transaction(() => {
    const activity = db.prepare(`INSERT INTO activities
      (id, name, icon, color, description, planned_minutes, created_at)
      VALUES (@id, @name, @icon, @color, @description, @planned_minutes, @created_at)
      ON CONFLICT(id) DO NOTHING`);
    const session = db.prepare(`INSERT INTO sessions
      (id, activity_id, title, description, started_at, ended_at)
      VALUES (@id, @activity_id, @title, @description, @started_at, @ended_at)
      ON CONFLICT(id) DO NOTHING`);
    const pause = db.prepare(`INSERT INTO session_pauses
      (id, session_id, started_at, ended_at)
      VALUES (@id, @session_id, @started_at, @ended_at)`);

    let activities = 0;
    for (const row of data.activities) activities += activity.run(row).changes;
    const added = new Set<string>();
    for (const row of data.sessions) {
      if (session.run(row).changes) added.add(row.id);
    }
    for (const row of data.pauses) {
      const parent = sessions.get(row.session_id);
      if (!parent || row.started_at < parent.started_at || row.ended_at > parent.ended_at) {
        throw new Error("Invalid pause in backup");
      }
      if (added.has(row.session_id)) pause.run(row);
    }
    return { activities, sessions: added.size };
  })();
}
