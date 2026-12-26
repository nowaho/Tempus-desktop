import { pathToFileURL } from "node:url";
import type {
  AppEventType,
  PluginAction,
  PluginDefinition,
  PluginSettingValue,
} from "@tempus/plugin-sdk";
import type {
  CommandExecuteParams,
  McpToolCallParams,
  RpcRequestMessage,
  SettingsChangedParams,
} from "shared/plugins/protocol";
import { createContext } from "./context";
import {
  getActionHandlers,
  getCommandHandlers,
  getEventHandlers,
  getMcpToolHandlers,
  getPlugin,
  getSettingsHandlers,
  isRunning,
  resetPluginState,
  setPlugin,
  setRunning,
} from "./host-state";
import { errorMessage } from "./host-transport";

function asRecord(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Host params must be an object");
  }
  return value as Record<string, unknown>;
}

function isPluginDefinition(value: unknown): value is PluginDefinition {
  return (
    value !== null &&
    typeof value === "object" &&
    typeof (value as { activate?: unknown }).activate === "function"
  );
}

function resolvePluginDefinition(loaded: unknown): PluginDefinition {
  let candidate: unknown = loaded;
  for (let depth = 0; depth < 4 && !isPluginDefinition(candidate); depth++) {
    if (candidate === null || typeof candidate !== "object") break;
    const record = candidate as { default?: unknown; plugin?: unknown };
    candidate = record.default ?? record.plugin;
  }

  if (!isPluginDefinition(candidate)) {
    throw new Error(
      "Plugin entry must export default definePlugin({ activate(ctx) })",
    );
  }
  return candidate;
}

async function handleActivate(params: unknown): Promise<{ ok: true }> {
  if (getPlugin() !== null || isRunning()) {
    throw new Error("Plugin is already active");
  }

  const input = asRecord(params);
  const entryPath = input.entryPath;
  if (typeof entryPath !== "string" || entryPath.length === 0) {
    throw new Error("activate requires entryPath");
  }

  const loaded: unknown = await import(pathToFileURL(entryPath).href);
  const definition = resolvePluginDefinition(loaded);

  setPlugin(definition);
  setRunning(true);
  try {
    await definition.activate(createContext());
  } catch (error) {
    resetPluginState();
    throw error;
  }

  return { ok: true };
}

async function handleDeactivate(): Promise<{ ok: true }> {
  const active = getPlugin();
  if (!active) {
    resetPluginState();
    return { ok: true };
  }

  try {
    if (active.deactivate) await active.deactivate();
  } finally {
    resetPluginState();
  }
  return { ok: true };
}

async function handleEventDispatch(params: unknown): Promise<{ ok: true }> {
  if (!isRunning()) return { ok: true };
  const input = asRecord(params);
  const event = input.event;
  if (typeof event !== "string") return { ok: true };

  const handlers = getEventHandlers().get(event as AppEventType);
  if (handlers) {
    for (const handler of [...handlers]) {
      try {
        await handler(input.payload);
      } catch (error) {
        console.error(
          `[plugin-host] event "${event}" handler failed: ${errorMessage(error)}`,
        );
      }
    }
  }
  return { ok: true };
}

async function handleCommandExecute(params: unknown): Promise<unknown> {
  const input = asRecord(params) as Partial<CommandExecuteParams> & Record<string, unknown>;
  const commandId = input.commandId;
  if (typeof commandId !== "string") {
    throw new Error("Command id must be a string");
  }
  const handler = getCommandHandlers().get(commandId);
  if (!handler) {
    throw new Error(`Command "${commandId}" is not handled by the plugin`);
  }
  return handler(input.args ?? null);
}

async function handleActionExecute(params: unknown): Promise<unknown> {
  const input = asRecord(params);
  const actionId = input.actionId;
  if (typeof actionId !== "string" || actionId.length === 0) {
    throw new Error("Action id must be a non-empty string");
  }
  const handler = getActionHandlers().get(actionId);
  if (!handler) {
    throw new Error(`Action "${actionId}" is not handled by the plugin`);
  }
  if (
    input.values !== undefined &&
    (input.values === null ||
      typeof input.values !== "object" ||
      Array.isArray(input.values))
  ) {
    throw new Error("Action values must be an object");
  }
  const action: PluginAction = {
    actionId,
    ...(input.values !== undefined
      ? { values: input.values as Record<string, unknown> }
      : {}),
    ...(input.payload !== undefined ? { payload: input.payload } : {}),
  };
  return handler(action);
}

async function handleMcpToolCall(params: unknown): Promise<unknown> {
  const input = asRecord(params) as Partial<McpToolCallParams> &
    Record<string, unknown>;
  const toolName = input.toolName;
  if (typeof toolName !== "string" || toolName.length === 0) {
    throw new Error("MCP tool name must be a non-empty string");
  }
  const args = input.arguments ?? {};
  if (args === null || typeof args !== "object" || Array.isArray(args)) {
    throw new Error("MCP tool arguments must be an object");
  }
  const handler = getMcpToolHandlers().get(toolName);
  if (!handler) {
    throw new Error(`MCP tool "${toolName}" is not handled by the plugin`);
  }
  return handler(args as Record<string, unknown>);
}

async function handleSettingsChanged(params: unknown): Promise<{ ok: true }> {
  if (!isRunning()) return { ok: true };
  const input = asRecord(params) as Partial<SettingsChangedParams> & Record<string, unknown>;
  const key = input.key;
  if (typeof key !== "string") return { ok: true };

  for (const handler of [...getSettingsHandlers()]) {
    try {
      await handler(key, input.value as PluginSettingValue);
    } catch (error) {
      console.error(
        `[plugin-host] settings handler for "${key}" failed: ${errorMessage(error)}`,
      );
    }
  }
  return { ok: true };
}

export function handleHostRequest(
  message: RpcRequestMessage,
): unknown | Promise<unknown> {
  const params = message.params ?? {};
  switch (message.method) {
    case "activate":
      return handleActivate(params);
    case "deactivate":
      return handleDeactivate();
    case "events.dispatch":
      return handleEventDispatch(params);
    case "commands.execute":
      return handleCommandExecute(params);
    case "actions.execute":
      return handleActionExecute(params);
    case "mcp.call":
      return handleMcpToolCall(params);
    case "settings.changed":
      return handleSettingsChanged(params);
    default:
      throw new Error(`Unknown host method "${message.method}"`);
  }
}
