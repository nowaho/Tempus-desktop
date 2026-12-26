import { unregisterOwnerCommands } from "#/shared/commands";
import { clearPluginMcpTools } from "../mcp";
import { clearPluginUi } from "../views";
import type { RunningPlugin } from "./types";

const runningPlugins = new Map<string, RunningPlugin>();

export function hasRunningPlugin(pluginId: string): boolean {
  return runningPlugins.has(pluginId);
}

export function getRunningPlugin(
  pluginId: string,
): RunningPlugin | undefined {
  return runningPlugins.get(pluginId);
}

export function addRunningPlugin(running: RunningPlugin): void {
  runningPlugins.set(running.pluginId, running);
}

export function listRunningPlugins(): RunningPlugin[] {
  return [...runningPlugins.values()];
}

export function rejectPending(running: RunningPlugin, error: Error): void {
  for (const pending of running.pending.values()) {
    clearTimeout(pending.timer);
    pending.reject(error);
  }
  running.pending.clear();
}

export function cleanupRunning(running: RunningPlugin): void {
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
