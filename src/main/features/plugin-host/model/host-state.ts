import type {
  AppEventType,
  PluginAction,
  PluginDefinition,
  PluginSettingValue,
} from "@tempus/plugin-sdk";

export type EventHandler = (payload: unknown) => unknown | Promise<unknown>;
export type CommandHandler = (args: unknown) => unknown | Promise<unknown>;
export type ActionHandler = (action: PluginAction) => unknown | Promise<unknown>;
export type McpToolHandler = (
  args: Record<string, unknown>,
) => unknown | Promise<unknown>;
export type SettingsHandler = (
  key: string,
  value: PluginSettingValue,
) => unknown | Promise<unknown>;

let plugin: PluginDefinition | null = null;
let running = false;
let eventHandlers = new Map<AppEventType, Set<EventHandler>>();
let commandHandlers = new Map<string, CommandHandler>();
let actionHandlers = new Map<string, ActionHandler>();
let mcpToolHandlers = new Map<string, McpToolHandler>();
let settingsHandlers = new Set<SettingsHandler>();

export function getPlugin(): PluginDefinition | null {
  return plugin;
}

export function setPlugin(value: PluginDefinition | null): void {
  plugin = value;
}

export function isRunning(): boolean {
  return running;
}

export function setRunning(value: boolean): void {
  running = value;
}

export function getEventHandlers(): Map<AppEventType, Set<EventHandler>> {
  return eventHandlers;
}

export function getCommandHandlers(): Map<string, CommandHandler> {
  return commandHandlers;
}

export function getActionHandlers(): Map<string, ActionHandler> {
  return actionHandlers;
}

export function getMcpToolHandlers(): Map<string, McpToolHandler> {
  return mcpToolHandlers;
}

export function getSettingsHandlers(): Set<SettingsHandler> {
  return settingsHandlers;
}

export function resetPluginState(): void {
  eventHandlers = new Map();
  commandHandlers = new Map();
  actionHandlers = new Map();
  mcpToolHandlers = new Map();
  settingsHandlers = new Set();
  plugin = null;
  running = false;
}
