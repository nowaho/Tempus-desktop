import type { ActivityRecord, SessionRecord } from "../types";

/**
 * Domain events emitted by main after a database commit.
 * Plugin host subscriptions and the debug logger listen to these events.
 */
export interface AppEventMap {
  "session.created": SessionRecord;
  "session.updated": SessionRecord;
  "session.completed": SessionRecord;
  "session.deleted": SessionRecord;
  "session.paused": SessionRecord;
  "session.resumed": SessionRecord;
  "activity.created": ActivityRecord;
  "activity.updated": ActivityRecord;
  "activity.deleted": ActivityRecord;
}

export type AppEventType = keyof AppEventMap;

export const APP_EVENT_TYPES = [
  "session.created",
  "session.updated",
  "session.completed",
  "session.deleted",
  "session.paused",
  "session.resumed",
  "activity.created",
  "activity.updated",
  "activity.deleted",
] as const satisfies readonly AppEventType[];
