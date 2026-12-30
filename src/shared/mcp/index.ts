import type { CreateSessionDto } from "../types/db";

export const MCP_METHODS = {
  listSessions: "list_sessions",
  addSession: "add_session",
  listPluginTools: "list_plugin_tools",
  callPluginTool: "call_plugin_tool",
  subscribePluginTools: "subscribe_plugin_tools",
} as const;

export type McpMethod = (typeof MCP_METHODS)[keyof typeof MCP_METHODS];

export interface McpRequestMessage {
  id: string;
  method: McpMethod;
  params?: CreateSessionDto | McpPluginToolCallParams;
}

export interface McpResponseMessage {
  id: string;
  result?: unknown;
  error?: string;
}

/** MCP tool contributed by an active plugin, ready for `tools/list`. */
export interface McpPluginToolDescriptor {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export interface McpPluginToolListResult {
  tools: McpPluginToolDescriptor[];
}

export interface McpPluginToolCallParams {
  name: string;
  arguments?: Record<string, unknown>;
}

/** Push notification sent to subscribed MCP sidecars when plugin tools change. */
export interface McpPluginToolsChangedMessage {
  type: "plugin_tools_changed";
  tools: McpPluginToolDescriptor[];
}
