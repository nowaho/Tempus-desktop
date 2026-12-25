import { pathToFileURL } from "node:url";
import { format } from "node:util";
import type {
  AppEventType,
  PluginAction,
  PluginContext,
  PluginDefinition,
  PluginSettingValue,
} from "@tempus/plugin-sdk";
import {
  isRpcMessage,
  type CommandExecuteParams,
  type McpToolCallParams,
  type RpcMessage,
  type RpcRequestMessage,
  type SettingsChangedParams,
} from "shared/plugins/protocol";

interface ParentPort {
  on(event: "message", listener: (event: { data: unknown }) => void): void;
  postMessage(message: unknown): void;
}

const parentPort = (process as unknown as { parentPort?: ParentPort })
  .parentPort;
if (!parentPort) {
  throw new Error("Plugin host must run in an Electron utility process");
}
const port: ParentPort = parentPort;

const RPC_TIMEOUT_MS = 10_000;

const hostConsole = {
  log: console.log.bind(console),
  info: console.info.bind(console),
  warn: console.warn.bind(console),
  error: console.error.bind(console),
  debug: console.debug.bind(console),
};

interface PendingHostRequest {
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

const pendingRequests = new Map<number, PendingHostRequest>();
let nextRequestId = 1;

type EventHandler = (payload: unknown) => unknown | Promise<unknown>;
type CommandHandler = (args: unknown) => unknown | Promise<unknown>;
type ActionHandler = (action: PluginAction) => unknown | Promise<unknown>;
type McpToolHandler = (
  args: Record<string, unknown>,
) => unknown | Promise<unknown>;
type SettingsHandler = (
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

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function asRecord(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Host params must be an object");
  }
  return value as Record<string, unknown>;
}

function postMessage(message: RpcMessage): void {
  try {
    port.postMessage(message);
  } catch (error) {
    hostConsole.error(
      `[plugin-host] postMessage failed: ${errorMessage(error)}`,
    );
  }
}

function callMain<T>(method: string, params: unknown): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const id = nextRequestId++;
    const timer = setTimeout(() => {
      pendingRequests.delete(id);
      reject(new Error(`Main did not respond to "${method}"`));
    }, RPC_TIMEOUT_MS);

    pendingRequests.set(id, {
      resolve: (value) => {
        clearTimeout(timer);
        resolve(value as T);
      },
      reject: (error) => {
        clearTimeout(timer);
        reject(error);
      },
      timer,
    });

    postMessage({ type: "request", id, method, params });
  });
}

/** Fire-and-forget RPC used by subscription methods that return void. */
function notifyMain(method: string, params: unknown): void {
  void callMain(method, params).catch((error: unknown) => {
    hostConsole.error(
      `[plugin-host] "${method}" failed: ${errorMessage(error)}`,
    );
  });
}

function resetPluginState(): void {
  eventHandlers = new Map();
  commandHandlers = new Map();
  actionHandlers = new Map();
  mcpToolHandlers = new Map();
  settingsHandlers = new Set();
  plugin = null;
  running = false;
}

function createContext(): PluginContext {
  return {
    events: {
      on(event, handler) {
        let handlers = eventHandlers.get(event);
        if (!handlers) {
          handlers = new Set();
          eventHandlers.set(event, handlers);
        }
        handlers.add(handler as EventHandler);
        notifyMain("events.on", { event });
      },
    },
    commands: {
      handle(commandId, handler) {
        commandHandlers.set(commandId, handler as CommandHandler);
        notifyMain("commands.handle", { commandId });
      },
    },
    actions: {
      on(actionId, handler) {
        if (typeof actionId !== "string" || actionId.length === 0) {
          throw new Error("Action id must be a non-empty string");
        }
        actionHandlers.set(actionId, handler as ActionHandler);
      },
    },
    mcp: {
      handle(toolName, handler) {
        if (typeof toolName !== "string" || toolName.length === 0) {
          throw new Error("MCP tool name must be a non-empty string");
        }
        mcpToolHandlers.set(toolName, handler as McpToolHandler);
        notifyMain("mcp.handle", { toolName });
      },
    },
    settings: {
      get<T extends PluginSettingValue = PluginSettingValue>(key: string) {
        return callMain<T>("settings.get", { key });
      },
      onChange(handler) {
        settingsHandlers.add(handler as SettingsHandler);
        notifyMain("settings.onChange", {});
      },
    },
    views: {
      async update(viewId, uiBlock) {
        await callMain("views.update", { viewId, block: uiBlock });
      },
    },
    stats: {
      hoursToday: () => callMain<number>("stats.hoursToday", {}),
    },
    sessions: {
      list: (query) => callMain("sessions.list", { query }),
      get: (id) => callMain("sessions.get", { id }),
      create: (dto) => callMain("sessions.create", { dto }),
      update: (id, dto) => callMain("sessions.update", { id, dto }),
      delete: (id) => callMain("sessions.delete", { id }),
    },
    pauses: {
      start: (sessionId) => callMain("pauses.start", { sessionId }),
      stop: (sessionId) => callMain("pauses.stop", { sessionId }),
    },
    activities: {
      list: (query) => callMain("activities.list", { query }),
      get: (id) => callMain("activities.get", { id }),
      create: (dto) => callMain("activities.create", { dto }),
      update: (id, dto) => callMain("activities.update", { id, dto }),
      delete: (id) => callMain("activities.delete", { id }),
    },
  };
}

function isPluginDefinition(value: unknown): value is PluginDefinition {
  return (
    value !== null &&
    typeof value === "object" &&
    typeof (value as { activate?: unknown }).activate === "function"
  );
}

function resolvePluginDefinition(loaded: unknown): PluginDefinition {
  // An ESM `import()` of a CommonJS bundle exposes `module.exports` as the
  // namespace default; esbuild's CJS output wraps the plugin's own `default`.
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
  if (plugin !== null || running) {
    throw new Error("Plugin is already active");
  }

  const input = asRecord(params);
  const entryPath = input.entryPath;
  if (typeof entryPath !== "string" || entryPath.length === 0) {
    throw new Error("activate requires entryPath");
  }

  const loaded: unknown = await import(pathToFileURL(entryPath).href);
  const definition = resolvePluginDefinition(loaded);

  plugin = definition;
  running = true;
  try {
    await definition.activate(createContext());
  } catch (error) {
    resetPluginState();
    throw error;
  }

  return { ok: true };
}

async function handleDeactivate(): Promise<{ ok: true }> {
  const active = plugin;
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
  if (!running) return { ok: true };
  const input = asRecord(params);
  const event = input.event;
  if (typeof event !== "string") return { ok: true };

  const handlers = eventHandlers.get(event as AppEventType);
  if (handlers) {
    for (const handler of [...handlers]) {
      try {
        await handler(input.payload);
      } catch (error) {
        hostConsole.error(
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
  const handler = commandHandlers.get(commandId);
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
  const handler = actionHandlers.get(actionId);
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
  const handler = mcpToolHandlers.get(toolName);
  if (!handler) {
    throw new Error(`MCP tool "${toolName}" is not handled by the plugin`);
  }
  return handler(args as Record<string, unknown>);
}

async function handleSettingsChanged(params: unknown): Promise<{ ok: true }> {
  if (!running) return { ok: true };
  const input = asRecord(params) as Partial<SettingsChangedParams> & Record<string, unknown>;
  const key = input.key;
  if (typeof key !== "string") return { ok: true };

  for (const handler of [...settingsHandlers]) {
    try {
      await handler(key, input.value as PluginSettingValue);
    } catch (error) {
      hostConsole.error(
        `[plugin-host] settings handler for "${key}" failed: ${errorMessage(error)}`,
      );
    }
  }
  return { ok: true };
}

function handleHostRequest(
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

function handleResponse(raw: { id: number; result?: unknown; error?: string }): void {
  const pending = pendingRequests.get(raw.id);
  if (!pending) return;
  pendingRequests.delete(raw.id);
  if (raw.error !== undefined) {
    pending.reject(new Error(raw.error));
  } else {
    pending.resolve(raw.result);
  }
}

function patchConsole(): void {
  const forward = (
    level: "log" | "info" | "warn" | "error" | "debug",
    original: (...args: unknown[]) => void,
  ) => {
    return (...args: unknown[]): void => {
      original(...args);
      if (!running) return;
      const message = format(...args);
      void callMain("logs.append", { level, message }).catch(() => {
        // Logging must never break the plugin or host.
      });
    };
  };

  console.log = forward("log", hostConsole.log);
  console.info = forward("info", hostConsole.info);
  console.warn = forward("warn", hostConsole.warn);
  console.error = forward("error", hostConsole.error);
  console.debug = forward("debug", hostConsole.debug);
}

export function runPluginHost(): void {
  patchConsole();
  port.on("message", (event) => {
    const raw = event.data;
    if (!isRpcMessage(raw)) return;

    if (raw.type === "response") {
      handleResponse(raw);
      return;
    }

    void Promise.resolve()
      .then(() => handleHostRequest(raw))
      .then((result) => {
        postMessage({
          type: "response",
          id: raw.id,
          result: result ?? null,
        });
      })
      .catch((error: unknown) => {
        postMessage({
          type: "response",
          id: raw.id,
          error: errorMessage(error),
        });
      });
  });
}
