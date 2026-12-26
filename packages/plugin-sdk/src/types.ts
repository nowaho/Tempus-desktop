export type PluginSettingValue = number | string | boolean;

export interface ActivityRecord {
  id: string;
  name: string;
  icon: string;
  color?: string;
  description?: string;
  plannedMinutes?: number;
  totalMinutes?: number;
  createdAt?: string;
}

export interface SessionPauseRecord {
  id: string;
  sessionId: string;
  startedAt: number;
  endedAt: number | null;
}

export interface SessionRecord {
  id: string;
  activity: ActivityRecord | null;
  title: string;
  description?: string;
  startedAt: number;
  endedAt: number | null;
  pauses: SessionPauseRecord[];
}

export interface CreateSessionPauseDto {
  startedAt: number;
  endedAt?: number | null;
}

export interface CreateSessionDto {
  id?: string;
  activityId: string | null;
  title: string;
  description?: string;
  startedAt: number;
  endedAt?: number | null;
  pauses?: CreateSessionPauseDto[];
}

export type SessionPauseAction = "start" | "stop";

export interface UpdateSessionDto {
  activityId?: string | null;
  title?: string;
  description?: string;
  startedAt?: number;
  endedAt?: number | null;
  pauseAction?: SessionPauseAction;
}

export type CreateActivityDto = Omit<
  ActivityRecord,
  "id" | "createdAt" | "totalMinutes"
> & {
  id?: string;
  createdAt?: string;
};

export type UpdateActivityDto = Partial<
  Omit<ActivityRecord, "id" | "totalMinutes">
>;

export type SortDirection = "asc" | "desc";

export interface SortRule<F extends string = string> {
  field: F;
  direction: SortDirection;
}

export interface MetaRange {
  from?: number;
  to?: number;
}

export interface QueryMeta<F extends string = string> {
  page?: number;
  perPage?: number;
  sort?: SortRule<F>[];
  range?: MetaRange;
}

export interface ResultMeta<F extends string = string> {
  page: number;
  perPage: number;
  total: number;
  totalPages: number;
  sort: SortRule<F>[];
  range?: MetaRange;
}

export interface Paged<T, F extends string = string> {
  items: T[];
  meta: ResultMeta<F>;
}

export type SessionSortField =
  | "startedAt"
  | "endedAt"
  | "title"
  | "description"
  | "activity"
  | "duration";

export type ActivitySortField =
  | "name"
  | "createdAt"
  | "plannedMinutes"
  | "totalMinutes";

export interface SessionListQuery {
  meta?: QueryMeta<SessionSortField>;
}

export interface ActivityListQuery {
  search?: string;
  meta?: QueryMeta<ActivitySortField>;
}

/** Domain events emitted by main after a database commit. */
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
