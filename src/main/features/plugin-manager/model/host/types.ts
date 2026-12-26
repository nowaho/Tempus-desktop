import type { UtilityProcess } from "electron";
import type { AppEventType } from "shared/plugins/events";
import type { PluginManifest } from "shared/plugins/types";

export const ACTIVATE_TIMEOUT_MS = 10_000;
export const DEACTIVATE_TIMEOUT_MS = 3_000;
export const COMMAND_TIMEOUT_MS = 10_000;
export const ACTION_TIMEOUT_MS = 10_000;
export const MCP_TOOL_TIMEOUT_MS = 30_000;

export interface PendingRequest {
  resolve: (value: unknown) => void;
  reject: (reason: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

export interface RunningPlugin {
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
