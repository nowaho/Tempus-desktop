import type {
  ActivityRecord,
  ActivityListQuery,
  ActivitySortField,
  AppEventMap,
  AppEventType,
  CreateActivityDto,
  CreateSessionDto,
  Paged,
  PluginSettingValue,
  SessionListQuery,
  SessionRecord,
  SessionSortField,
  UpdateActivityDto,
  UpdateSessionDto,
} from "./types";
import type { UiBlock } from "./ui";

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
  /** Update a declared view or page with the same DSL. */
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
