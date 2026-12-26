import { z } from "zod";
import type {
  ActionExecuteParams,
  CommandExecuteParams,
  McpToolCallParams,
  SettingsChangedParams,
} from "shared/plugins/protocol";
import type { PluginActionRequest } from "shared/plugins/types";
import { getPluginInfo } from "../manager";
import {
  isPluginMcpToolHandled,
  parsePluginMcpToolName,
} from "../mcp";
import { getRunningPlugin } from "./state";
import { sendPluginNotification, sendPluginRequest } from "./transport";
import {
  ACTION_TIMEOUT_MS,
  COMMAND_TIMEOUT_MS,
  MCP_TOOL_TIMEOUT_MS,
} from "./types";

const actionRequestSchema: z.ZodType<PluginActionRequest> = z.object({
  pluginId: z.string().min(1),
  actionId: z.string().min(1),
  values: z.record(z.string(), z.unknown()).optional(),
  payload: z.unknown().optional(),
});

/**
 * Forward a renderer UI action to the active plugin process and wait for its
 * handler, with a timeout so a stuck plugin cannot block a renderer forever.
 */
export async function dispatchPluginAction(
  request: unknown,
): Promise<unknown> {
  const parsed = actionRequestSchema.parse(request);
  const running = getRunningPlugin(parsed.pluginId);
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

  const running = getRunningPlugin(pluginId);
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

  const running = getRunningPlugin(parsed.pluginId);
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
  const running = getRunningPlugin(pluginId);
  if (!running || running.disposed) return;
  const params: SettingsChangedParams = { key, value };
  sendPluginNotification(running, "settings.changed", params);
}
