import { APP_EVENT_TYPES, type AppEventType } from "shared/plugins/events";
import {
  isRpcMessage,
  type CommandExecuteParams,
  type EventDispatchParams,
} from "shared/plugins/protocol";
import type { PluginCapability } from "shared/plugins/types";
import { registerCommand } from "#/shared/commands";
import { onAppEvent } from "#/shared/events";
import {
  appendPluginLog,
  setPluginRuntimeStatus,
} from "../manager";
import { registerPluginMcpTool } from "../mcp";
import { assertCapability, callPluginApi } from "../rpc";
import {
  registerPluginCommand,
  updatePluginView,
} from "../views";
import { cleanupRunning, rejectPending } from "./state";
import {
  handlePluginResponse,
  postResponse,
  sendPluginNotification,
  sendPluginRequest,
  toErrorMessage,
} from "./transport";
import {
  COMMAND_TIMEOUT_MS,
  type RunningPlugin,
} from "./types";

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

export function handleEventsOn(
  running: RunningPlugin,
  params: unknown,
): unknown {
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

export function handleCommandsHandle(
  running: RunningPlugin,
  params: unknown,
): unknown {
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

export function handleMcpToolHandle(
  running: RunningPlugin,
  params: unknown,
): unknown {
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

export function handlePluginMessage(
  running: RunningPlugin,
  raw: unknown,
): void {
  if (!isRpcMessage(raw)) return;

  if (raw.type === "response") {
    handlePluginResponse(running, raw);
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

export function handleProcessExit(
  running: RunningPlugin,
  code: number,
): void {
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
