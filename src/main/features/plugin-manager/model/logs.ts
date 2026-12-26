import {
  findCachedPlugin,
  getCachedSnapshot,
  publishSnapshot,
} from "./snapshot";

const pluginLogs = new Map<string, string[]>();
const MAX_PLUGIN_LOG_LINES = 200;

export function logBufferFor(pluginId: string): string[] {
  let logs = pluginLogs.get(pluginId);
  if (!logs) {
    logs = [];
    pluginLogs.set(pluginId, logs);
  }
  return logs;
}

export function appendPluginLog(
  pluginId: string,
  level: string,
  message: string,
): void {
  const logs = logBufferFor(pluginId);
  const timestamp = new Date().toLocaleTimeString("en-GB", {
    hour12: false,
  });
  logs.push(`[${timestamp}] [${level}] ${message}`);
  if (logs.length > MAX_PLUGIN_LOG_LINES) {
    logs.splice(0, logs.length - MAX_PLUGIN_LOG_LINES);
  }

  const snapshot = getCachedSnapshot();
  const plugin = findCachedPlugin(pluginId);
  if (plugin && snapshot) {
    plugin.logs = logs;
    publishSnapshot(snapshot);
  }
}

export function clearPluginLogs(pluginId: string): void {
  const logs: string[] = [];
  pluginLogs.set(pluginId, logs);
  const plugin = findCachedPlugin(pluginId);
  if (plugin) plugin.logs = logs;
}

export function clearAllPluginLogs(): void {
  pluginLogs.clear();
}

export function prunePluginLogs(keepIds: ReadonlySet<string>): void {
  for (const pluginId of [...pluginLogs.keys()]) {
    if (!keepIds.has(pluginId)) pluginLogs.delete(pluginId);
  }
}
