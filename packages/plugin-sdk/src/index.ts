/**
 * Tempus plugin SDK (v1).
 *
 * The SDK is bundled into a plugin's `index.js` by its build step. At runtime
 * the host in the utility process passes a `ctx` object whose calls become RPC
 * messages to the main process; main validates permissions and schema.
 */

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

/**
 * Declarative UI block. Tempus validates the exact block props in main and
 * renders them with its own components; plugins never ship renderer code.
 */
export interface UiBlock {
  type: string;
  [key: string]: unknown;
}

export interface UiStatProps {
  label: string;
  value: string | number;
  hint?: string;
  icon?: string;
}

export interface UiTextProps {
  text: string;
  variant?: "body" | "muted" | "heading";
}

export interface UiListItem {
  id?: string;
  label: string;
  description?: string;
  value?: string | number;
}

export interface UiListProps {
  items: UiListItem[];
  emptyText?: string;
}

export interface UiTableColumn {
  key: string;
  label: string;
}

export interface UiTableProps {
  columns: UiTableColumn[];
  rows: Record<string, unknown>[];
  emptyText?: string;
}

export interface UiProgressProps {
  label: string;
  /** Current progress. Compared against `max` (default 1). */
  value: number;
  max?: number;
  hint?: string;
}

export interface UiChartPoint {
  label: string;
  value: number;
}

export interface UiChartProps {
  data: UiChartPoint[];
  kind?: "line" | "bar";
  label?: string;
}

export interface UiFormField {
  name: string;
  label: string;
  type: "text" | "number" | "boolean" | "select";
  options?: { label: string; value: string }[];
  placeholder?: string;
  required?: boolean;
}

export interface UiFormProps {
  action: string;
  fields: UiFormField[];
  submitLabel?: string;
}

export interface UiButtonProps {
  label: string;
  action: string;
  variant?: "default" | "outline" | "ghost" | "destructive";
  disabled?: boolean;
  payload?: unknown;
}

export interface UiStackProps {
  direction?: "row" | "column";
  gap?: "sm" | "md" | "lg";
  children: UiBlock[];
}

function block(type: string, props: object): UiBlock {
  return { type, ...props };
}

/** Builders for UI blocks rendered by Tempus. */
export const ui = {
  stat: (props: UiStatProps): UiBlock => block("stat", props),
  text: (props: UiTextProps): UiBlock => block("text", props),
  list: (props: UiListProps): UiBlock => block("list", props),
  table: (props: UiTableProps): UiBlock => block("table", props),
  progress: (props: UiProgressProps): UiBlock => block("progress", props),
  chart: (props: UiChartProps): UiBlock => block("chart", props),
  form: (props: UiFormProps): UiBlock => block("form", props),
  button: (props: UiButtonProps): UiBlock => block("button", props),
  stack: (props: UiStackProps): UiBlock => block("stack", props),
} as const;

/** Action payloads are produced by Tempus when a user interacts with a block. */
export interface PluginAction {
  actionId: string;
  /** Values submitted by a form block. */
  values?: Record<string, unknown>;
  /** Optional static payload declared on a button block. */
  payload?: unknown;
}

export interface PluginContext {
  events: {
    on<K extends AppEventType>(
      event: K,
      handler: (payload: AppEventMap[K]) => void | Promise<void>,
    ): void;
  };
  commands: {
    handle(
      commandId: string,
      handler: (args: unknown) => unknown | Promise<unknown>,
    ): void;
  };
  actions: {
    /** Handle an action emitted by a button or form block. */
    on(
      actionId: string,
      handler: (action: PluginAction) => unknown | Promise<unknown>,
    ): void;
  };
  mcp: {
    /**
     * Handle an MCP tool declared in `contributes.mcpTools`. Tempus exposes it
     * to MCP clients as `<pluginId>__<toolName>` while the plugin is active.
     */
    handle(
      toolName: string,
      handler: (args: Record<string, unknown>) => unknown | Promise<unknown>,
    ): void;
  };
  settings: {
    get<T extends PluginSettingValue = PluginSettingValue>(
      key: string,
    ): Promise<T>;
    onChange(
      handler: (key: string, value: PluginSettingValue) => void | Promise<void>,
    ): void;
  };
/** Update or clear a declared page's content with the same DSL. */
  views: {
    update(viewId: string, block: UiBlock): Promise<void>;
  };
  stats: {
    /** Total tracked focus hours for the current local calendar day. */
    hoursToday(): Promise<number>;
  };
  sessions: {
    list(
      query?: SessionListQuery,
    ): Promise<Paged<SessionRecord, SessionSortField>>;
    get(id: string): Promise<SessionRecord | null>;
    create(dto: CreateSessionDto): Promise<SessionRecord>;
    update(id: string, dto: UpdateSessionDto): Promise<SessionRecord | null>;
    delete(id: string): Promise<boolean>;
  };
  pauses: {
    start(sessionId: string): Promise<SessionRecord | null>;
    stop(sessionId: string): Promise<SessionRecord | null>;
  };
  activities: {
    list(
      query?: ActivityListQuery,
    ): Promise<Paged<ActivityRecord, ActivitySortField>>;
    get(id: string): Promise<ActivityRecord | null>;
    create(dto: CreateActivityDto): Promise<ActivityRecord>;
    update(id: string, dto: UpdateActivityDto): Promise<ActivityRecord | null>;
    delete(id: string): Promise<boolean>;
  };
}

export interface PluginDefinition {
  activate(ctx: PluginContext): void | Promise<void>;
  deactivate?(): void | Promise<void>;
}

/** Identity helper that gives plugin entry modules typed `activate`/`deactivate`. */
export function definePlugin(definition: PluginDefinition): PluginDefinition {
  return definition;
}
