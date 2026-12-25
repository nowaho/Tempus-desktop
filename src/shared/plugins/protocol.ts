import type { AppEventType } from "./events";

/**
 * RPC messages are exchanged between the plugin host runner (utility process)
 * and main. Requests have an incrementing id per sender; responses echo it.
 */
export interface RpcRequestMessage {
  type: "request";
  id: number;
  method: string;
  params?: unknown;
}

export interface RpcResponseMessage {
  type: "response";
  id: number;
  result?: unknown;
  error?: string;
}

export type RpcMessage = RpcRequestMessage | RpcResponseMessage;

export interface ActivateParams {
  pluginDir: string;
  entryPath: string;
}

export interface EventDispatchParams {
  event: AppEventType;
  payload: unknown;
}

export interface CommandExecuteParams {
  commandId: string;
  args: unknown;
}

export interface ActionExecuteParams {
  actionId: string;
  values?: Record<string, unknown>;
  payload?: unknown;
}

export interface CommandHandleParams {
  commandId: string;
}

export interface McpToolHandleParams {
  toolName: string;
}

export interface McpToolCallParams {
  toolName: string;
  arguments: Record<string, unknown>;
}

export interface SettingsGetParams {
  key: string;
}

export interface SettingsChangedParams {
  key: string;
  value: unknown;
}

export interface EventsOnParams {
  event: AppEventType;
}

export function isRpcMessage(value: unknown): value is RpcMessage {
  if (value === null || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  if (typeof record.id !== "number") return false;
  if (record.type === "request") {
    return typeof record.method === "string";
  }
  return record.type === "response";
}
