import path from "node:path";
import { z } from "zod";
import { utilityProcess, type UtilityProcess } from "electron";
import { APP_EVENT_TYPES, type AppEventType } from "shared/plugins/events";
import {
  isRpcMessage,
  type ActivateParams,
  type ActionExecuteParams,
  type CommandExecuteParams,
  type EventDispatchParams,
  type McpToolCallParams,
  type RpcMessage,
  type SettingsChangedParams,
} from "shared/plugins/protocol";
import type {
  PluginActionRequest,
  PluginCapability,
  PluginManifest,
} from "shared/plugins/types";
import { registerCommand, unregisterOwnerCommands } from "#/shared/commands";
import { onAppEvent } from "#/shared/events";
import {
  appendPluginLog,
  clearPluginLogs,
  getPluginInfo,
  isPluginEnabledInState,
  setPluginRuntimeStatus,
} from "./manager";
import {
  clearPluginMcpTools,
  isPluginMcpToolHandled,
  notifyActivePluginMcpTools,
  parsePluginMcpToolName,
  registerPluginMcpTool,
} from "./mcp";
import { assertCapability, callPluginApi } from "./rpc";
import {
  activatePluginUi,
  clearPluginUi,
  registerPluginCommand,
  updatePluginView,
} from "./views";

const ACTIVATE_TIMEOUT_MS = 10_000;
const DEACTIVATE_TIMEOUT_MS = 3_000;
const COMMAND_TIMEOUT_MS = 10_000;
const ACTION_TIMEOUT_MS = 10_000;
const MCP_TOOL_TIMEOUT_MS = 30_000;

const actionRequestSchema: z.ZodType<PluginActionRequest> = z.object({
  pluginId: z.string().min(1),
  actionId: z.string().min(1),
  values: z.record(z.string(), z.unknown()).optional(),
  payload: z.unknown().optional(),
});

interface PendingRequest {
  resolve: (value: unknown) => void;
  reject: (reason: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

interface RunningPlugin {
  pluginId: string;
  manifest: PluginManifest;
  process: UtilityProcess;
  nextRequestId: number;
  pending: Map<number, PendingRequest>;
  eventUnsubscribers: Map<AppEventType, () => void>;
  commandUnsubscribers: Map<string, () => void>;
  stopping: boolean;
  disposed: boolean;
}

const runningPlugins = new Map<string, RunningPlugin>();

function toErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function asRecord(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("RPC params must be an object");
  }
  return value as Record<string, unknown>;
}

function isAppEventType(value: unknown): value is AppEventType {
  return (
    typeof value === "string" &&
    (APP_EVENT_TYPES as readonly string[]).includes(value)
  );
}

function capabilityForEvent(event: AppEventType): PluginCapability {
  return event.startsWith("activity.")
    ? "activities:read"
    : "sessions:read";
}

function sendPluginRequest<T>(
  running: RunningPlugin,
  method: string,
  params: unknown,
  timeoutMs: number,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    if (running.disposed) {
      reject(new Error(`Plugin "${running.pluginId}" is not running`));
      return;
    }

    const id = running.nextRequestId++;
    const timer = setTimeout(() => {
      running.pending.delete(id);
      reject(
        new Error(
          `Plugin "${running.pluginId}" did not respond to "${method}"`,
        ),
      );
    }, timeoutMs);

    running.pending.set(id, {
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

    const message: RpcMessage = {
      type: "request",
      id,
      method,
      params,
    };

    try {
      running.process.postMessage(message);
    } catch (error) {
      clearTimeout(timer);
      running.pending.delete(id);
      reject(
        new Error(
          `Could not send "${method}" to plugin "${running.pluginId}": ${toErrorMessage(error)}`,
        ),
      );
    }
  });
}

function sendPluginNotification(
  running: RunningPlugin,
  method: string,
  params: unknown,
): void {
  if (running.disposed) return;

  const message: RpcMessage = {
    type: "request",
    id: running.nextRequestId++,
    method,
    params,
  };

  try {
    running.process.postMessage(message);
  } catch (error) {
    console.error(
      `[plugins] Could not notify "${running.pluginId}" (${method}):`,
      error,
    );
  }
}

function rejectPending(running: RunningPlugin, error: Error): void {
  for (const pending of running.pending.values()) {
    clearTimeout(pending.timer);
    pending.reject(error);
  }
  running.pending.clear();
}

function cleanupRunning(running: RunningPlugin): void {
  if (running.disposed) return;
  running.disposed = true;
  runningPlugins.delete(running.pluginId);

  for (const unsubscribe of running.eventUnsubscribers.values()) {
    try {
      unsubscribe();
    } catch (error) {
      console.error(`[plugins] event cleanup failed:`, error);
    }
  }
  running.eventUnsubscribers.clear();

  for (const unsubscribe of running.commandUnsubscribers.values()) {
    try {
      unsubscribe();
    } catch (error) {
      console.error(`[plugins] command cleanup failed:`, error);
    }
  }
  running.commandUnsubscribers.clear();
  unregisterOwnerCommands(running.pluginId);
  clearPluginMcpTools(running.pluginId);
  clearPluginUi(running.pluginId);

  rejectPending(
    running,
    new Error(`Plugin "${running.pluginId}" is no longer running`),
  );
}

function handleEventsOn(running: RunningPlugin, params: unknown): unknown {
  const { event } = asRecord(params);
  if (!isAppEventType(event)) {
    throw new Error(`Unknown event "${String(event)}"`);
  }

  assertCapability(running.manifest, capabilityForEvent(event));

  if (!running.eventUnsubscribers.has(event)) {
    const unsubscribe = onAppEvent(event, (payload) => {
      if (running.disposed || running.stopping) return;
      const dispatch: EventDispatchParams = { event, payload };
      sendPluginNotification(running, "events.dispatch", dispatch);
    });
    running.eventUnsubscribers.set(event, unsubscribe);
  }

  return { ok: true };
}

function handleCommandsHandle(running: RunningPlugin, params: unknown): unknown {
  const { commandId } = asRecord(params);
  if (typeof commandId !== "string" || commandId.length === 0) {
    throw new Error("Command id must be a non-empty string");
  }

  const declared = running.manifest.contributes.commands.find(
    (command) => command.id === commandId,
  );
  if (!declared) {
    throw new Error(
      `Command "${commandId}" is not declared in the plugin manifest`,
    );
  }

  running.commandUnsubscribers.get(commandId)?.();

  const unregister = registerCommand({
    id: `${running.pluginId}__${commandId}`,
    title: declared.title,
    owner: running.pluginId,
    execute: (args: unknown) => {
      const commandParams: CommandExecuteParams = { commandId, args };
      return sendPluginRequest(
        running,
        "commands.execute",
        commandParams,
        COMMAND_TIMEOUT_MS,
      );
    },
  });

  running.commandUnsubscribers.set(commandId, unregister);
  registerPluginCommand(running.pluginId, commandId);
  return { ok: true };
}

function handleMcpToolHandle(running: RunningPlugin, params: unknown): unknown {
  const { toolName } = asRecord(params);
  if (typeof toolName !== "string" || toolName.length === 0) {
    throw new Error("MCP tool name must be a non-empty string");
  }
  const declared = running.manifest.contributes.mcpTools.find(
    (tool) => tool.name === toolName,
  );
  if (!declared) {
    throw new Error(
      `MCP tool "${toolName}" is not declared in the plugin manifest`,
    );
  }
  registerPluginMcpTool(running.pluginId, toolName);
  return { ok: true };
}

function handleLogsAppend(running: RunningPlugin, params: unknown): unknown {
  const { level, message } = asRecord(params);
  if (typeof message !== "string") {
    throw new Error("Log message must be a string");
  }
  const normalizedLevel =
    level === "warn" || level === "error" || level === "debug"
      ? level
      : "log";
  appendPluginLog(running.pluginId, normalizedLevel, message);
  const line = `[plugin:${running.pluginId}] ${message}`;
  if (normalizedLevel === "error") console.error(line);
  else if (normalizedLevel === "warn") console.warn(line);
  else console.log(line);
  return { ok: true };
}

function handlePluginRequest(
  running: RunningPlugin,
  method: string,
  params: unknown,
): unknown | Promise<unknown> {
  switch (method) {
    case "events.on":
      return handleEventsOn(running, params);
    case "commands.handle":
      return handleCommandsHandle(running, params);
    case "mcp.handle":
      return handleMcpToolHandle(running, params);
    case "settings.onChange":
      return { ok: true };
    case "views.update":
      return updatePluginView(running.manifest, params);
    case "logs.append":
      return handleLogsAppend(running, params);
    default:
      return callPluginApi(running.manifest, method, params);
  }
}

function postResponse(
  running: RunningPlugin,
  response: RpcMessage,
): void {
  if (running.disposed) return;
  try {
    running.process.postMessage(response);
  } catch (error) {
    console.error(
      `[plugins] Could not respond to "${running.pluginId}":`,
      error,
    );
  }
}

function handlePluginMessage(running: RunningPlugin, raw: unknown): void {
  if (!isRpcMessage(raw)) return;

  if (raw.type === "response") {
    const pending = running.pending.get(raw.id);
    if (!pending) return;
    running.pending.delete(raw.id);
    if (raw.error !== undefined) {
      pending.reject(new Error(raw.error));
    } else {
      pending.resolve(raw.result);
    }
    return;
  }

  void Promise.resolve()
    .then(() => handlePluginRequest(running, raw.method, raw.params))
    .then((result) => {
      postResponse(running, {
        type: "response",
        id: raw.id,
        result: result ?? null,
      });
    })
    .catch((error: unknown) => {
      postResponse(running, {
        type: "response",
        id: raw.id,
        error: toErrorMessage(error),
      });
    });
}

function handleProcessExit(running: RunningPlugin, code: number): void {
  if (running.stopping) {
    rejectPending(running, new Error("Plugin process exited during shutdown"));
    return;
  }
  if (running.disposed) return;

  cleanupRunning(running);
  const message = `Plugin process exited with code ${code}`;
  console.error(`[plugins] "${running.pluginId}": ${message}`);
  setPluginRuntimeStatus(running.pluginId, "crashed", message);
}

export function isPluginRunning(pluginId: string): boolean {
  return runningPlugins.has(pluginId);
}

export async function startPlugin(pluginId: string): Promise<void> {
  if (runningPlugins.has(pluginId)) return;

  const info = getPluginInfo(pluginId);
  if (!info || info.status === "invalid" || !info.manifest) {
    throw new Error(
      info?.error ?? `Plugin "${pluginId}" is not available`,
    );
  }
  if (!isPluginEnabledInState(pluginId)) {
    throw new Error(`Plugin "${pluginId}" is not enabled`);
  }

  const entryPath = path.join(info.dir, info.manifest.main);
  clearPluginLogs(pluginId);
  setPluginRuntimeStatus(pluginId, "starting");

  let child: UtilityProcess;
  try {
    child = utilityProcess.fork(
      path.join(import.meta.dirname, "plugin-host.js"),
      [],
      {
        serviceName: `Tempus Plugin: ${info.name}`,
        cwd: info.dir,
      },
    );
  } catch (error) {
    const message = `Failed to start plugin process: ${toErrorMessage(error)}`;
    console.error(`[plugins] "${pluginId}": ${message}`);
    setPluginRuntimeStatus(pluginId, "crashed", message);
    return;
  }

  const running: RunningPlugin = {
    pluginId,
    manifest: info.manifest,
    process: child,
    nextRequestId: 1,
    pending: new Map(),
    eventUnsubscribers: new Map(),
    commandUnsubscribers: new Map(),
    stopping: false,
    disposed: false,
  };
  runningPlugins.set(pluginId, running);

  child.on("message", (message: unknown) => {
    handlePluginMessage(running, message);
  });
  child.on("exit", (code: number) => {
    handleProcessExit(running, code);
  });
  child.on("error", (type, location) => {
    console.error(
      `[plugins] "${pluginId}" process error (${type}) at ${location}`,
    );
  });

  try {
    const activateParams: ActivateParams = {
      pluginDir: info.dir,
      entryPath,
    };
    await sendPluginRequest(
      running,
      "activate",
      activateParams,
      ACTIVATE_TIMEOUT_MS,
    );
    if (running.disposed || running.stopping) return;
    activatePluginUi(running.manifest);
    notifyActivePluginMcpTools(running.pluginId);
    setPluginRuntimeStatus(pluginId, "active");
    console.log(`[plugins] "${pluginId}" activated`);
  } catch (error) {
    if (running.disposed) return;
    const message = `Plugin "${pluginId}" failed to activate: ${toErrorMessage(error)}`;
    console.error(`[plugins] ${message}`);
    running.stopping = true;
    cleanupRunning(running);
    try {
      child.kill();
    } catch (killError) {
      console.error(`[plugins] Could not kill "${pluginId}":`, killError);
    }
    setPluginRuntimeStatus(pluginId, "crashed", message);
  }
}

export async function stopPlugin(pluginId: string): Promise<void> {
  const running = runningPlugins.get(pluginId);
  if (!running) return;

  running.stopping = true;
  setPluginRuntimeStatus(pluginId, "stopping");

  try {
    await sendPluginRequest(
      running,
      "deactivate",
      {},
      DEACTIVATE_TIMEOUT_MS,
    );
  } catch (error) {
    console.warn(
      `[plugins] "${pluginId}" deactivate failed: ${toErrorMessage(error)}`,
    );
  }

  cleanupRunning(running);
  try {
    running.process.kill();
  } catch (error) {
    console.error(`[plugins] Could not stop "${pluginId}":`, error);
  }
}

export async function stopAllPlugins(): Promise<void> {
  const ids = [...runningPlugins.keys()];
  await Promise.all(ids.map((pluginId) => stopPlugin(pluginId)));
}

/**
 * Forward a renderer UI action to the active plugin process and wait for its
 * handler, with a timeout so a stuck plugin cannot block a renderer forever.
 */
export async function dispatchPluginAction(
  request: unknown,
): Promise<unknown> {
  const parsed = actionRequestSchema.parse(request);
  const running = runningPlugins.get(parsed.pluginId);
  if (!running || running.disposed || running.stopping) {
    throw new Error(`Plugin "${parsed.pluginId}" is not running`);
  }

  const info = getPluginInfo(parsed.pluginId);
  if (info?.status !== "active") {
    throw new Error(`Plugin "${parsed.pluginId}" is not active`);
  }

  const params: ActionExecuteParams = {
    actionId: parsed.actionId,
    ...(parsed.values !== undefined ? { values: parsed.values } : {}),
    ...(parsed.payload !== undefined ? { payload: parsed.payload } : {}),
  };
  return sendPluginRequest(
    running,
    "actions.execute",
    params,
    ACTION_TIMEOUT_MS,
  );
}

/**
 * Execute a command declared and handled by the active plugin. The renderer
 * palette calls this through `plugins:execute-command`.
 */
export async function dispatchPluginCommand(
  request: unknown,
): Promise<unknown> {
  if (request === null || typeof request !== "object" || Array.isArray(request)) {
    throw new Error("Invalid plugin command request");
  }
  const input = request as Record<string, unknown>;
  const pluginId = input.pluginId;
  const commandId = input.commandId;
  if (typeof pluginId !== "string" || pluginId.length === 0) {
    throw new Error("Plugin id must be a non-empty string");
  }
  if (typeof commandId !== "string" || commandId.length === 0) {
    throw new Error("Command id must be a non-empty string");
  }

  const running = runningPlugins.get(pluginId);
  if (!running || running.disposed || running.stopping) {
    throw new Error(`Plugin "${pluginId}" is not running`);
  }
  const info = getPluginInfo(pluginId);
  if (info?.status !== "active") {
    throw new Error(`Plugin "${pluginId}" is not active`);
  }
  const declared = running.manifest.contributes.commands.find(
    (command) => command.id === commandId,
  );
  if (!declared) {
    throw new Error(
      `Command "${commandId}" is not declared in the plugin manifest`,
    );
  }

  const params: CommandExecuteParams = {
    commandId,
    args: input.args ?? null,
  };
  return sendPluginRequest(
    running,
    "commands.execute",
    params,
    COMMAND_TIMEOUT_MS,
  );
}

/**
 * Execute an MCP tool exposed by an active plugin. The MCP sidecar calls this
 * after mapping `<pluginId>__<toolName>` back to the plugin and its declared
 * tool. Plugin errors are returned to the sidecar as tool errors.
 */
export async function dispatchPluginMcpTool(
  request: unknown,
): Promise<unknown> {
  if (request === null || typeof request !== "object" || Array.isArray(request)) {
    throw new Error("Invalid plugin MCP tool request");
  }
  const input = request as Record<string, unknown>;
  const name = input.name;
  if (typeof name !== "string" || name.length === 0) {
    throw new Error("MCP tool name must be a non-empty string");
  }
  const rawArgs = input.arguments ?? {};
  if (rawArgs === null || typeof rawArgs !== "object" || Array.isArray(rawArgs)) {
    throw new Error("MCP tool arguments must be an object");
  }
  const parsed = parsePluginMcpToolName(name);
  if (!parsed) {
    throw new Error(`Unknown plugin MCP tool "${name}"`);
  }

  const running = runningPlugins.get(parsed.pluginId);
  if (!running || running.disposed || running.stopping) {
    throw new Error(`Plugin "${parsed.pluginId}" is not running`);
  }
  const info = getPluginInfo(parsed.pluginId);
  if (info?.status !== "active") {
    throw new Error(`Plugin "${parsed.pluginId}" is not active`);
  }
  const declared = running.manifest.contributes.mcpTools.find(
    (tool) => tool.name === parsed.toolName,
  );
  if (!declared) {
    throw new Error(
      `MCP tool "${name}" is not declared in the plugin manifest`,
    );
  }
  if (!isPluginMcpToolHandled(parsed.pluginId, parsed.toolName)) {
    throw new Error(`MCP tool "${name}" is not available`);
  }

  const params: McpToolCallParams = {
    toolName: parsed.toolName,
    arguments: rawArgs as Record<string, unknown>,
  };
  return sendPluginRequest(running, "mcp.call", params, MCP_TOOL_TIMEOUT_MS);
}

export function notifyPluginSettingChanged(
  pluginId: string,
  key: string,
  value: unknown,
): void {
  const running = runningPlugins.get(pluginId);
  if (!running || running.disposed) return;
  const params: SettingsChangedParams = { key, value };
  sendPluginNotification(running, "settings.changed", params);
}

/** Synchronous cleanup used on app quit. */
export function killAllPlugins(): void {
  for (const running of [...runningPlugins.values()]) {
    running.stopping = true;
    cleanupRunning(running);
    try {
      running.process.kill();
    } catch (error) {
      console.error(
        `[plugins] Could not stop "${running.pluginId}" on quit:`,
        error,
      );
    }
  }
  runningPlugins.clear();
}
