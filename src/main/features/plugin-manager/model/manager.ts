import type {
  PluginInfo,
  PluginsSnapshot,
} from "shared/plugins/types";
import {
  clearPluginRuntimeStatus,
  clearRuntimeStates,
  setRuntimeState,
  type PluginRuntimeStatus,
} from "./runtime-state";
import { scanPlugins } from "./scan";
import {
  getCachedSnapshot,
  getPluginFingerprint,
  publishSnapshot,
} from "./snapshot";
import { readPluginState, writePluginState } from "./storage";

export type { PluginRuntimeStatus } from "./runtime-state";
export {
  appendPluginLog,
  clearAllPluginLogs,
  clearPluginLogs,
} from "./logs";
export {
  clearPluginRuntimeStatus,
  clearRuntimeStates,
} from "./runtime-state";
export {
  getPluginSettingValue,
  setPluginSettingValue,
} from "./settings";

export function initializePluginManager(): PluginsSnapshot {
  clearRuntimeStates();
  return scanPlugins();
}

export function listPlugins(): PluginsSnapshot {
  return getCachedSnapshot() ?? scanPlugins();
}

export function getPluginInfo(pluginId: string): PluginInfo | null {
  return (
    listPlugins().plugins.find((plugin) => plugin.id === pluginId) ?? null
  );
}

export function reloadPluginScan(): PluginsSnapshot {
  return scanPlugins();
}

export function setPluginRuntimeStatus(
  pluginId: string,
  status: PluginRuntimeStatus,
  error?: string,
): PluginsSnapshot {
  const snapshot = getCachedSnapshot() ?? scanPlugins();
  const plugin = snapshot.plugins.find((item) => item.id === pluginId);
  if (!plugin) return snapshot;

  setRuntimeState(
    pluginId,
    error !== undefined ? { status, error } : { status },
  );
  plugin.status = status;
  if (error !== undefined) {
    plugin.error = error;
  } else {
    delete plugin.error;
  }

  publishSnapshot(snapshot);
  return snapshot;
}

export function publishPluginsSnapshot(
  snapshot?: PluginsSnapshot,
): PluginsSnapshot {
  const value = snapshot ?? getCachedSnapshot() ?? scanPlugins();
  publishSnapshot(value);
  return value;
}

export function isPluginEnabledInState(pluginId: string): boolean {
  return Boolean(readPluginState()[pluginId]?.enabled);
}

export function setPluginEnabledState(
  pluginId: string,
  enabled: boolean,
): PluginsSnapshot {
  const snapshot = getCachedSnapshot() ?? scanPlugins();
  const plugin = snapshot.plugins.find((item) => item.id === pluginId);
  if (!plugin) {
    throw new Error(`Plugin "${pluginId}" not found`);
  }
  if (plugin.status === "invalid" || !plugin.manifest) {
    throw new Error(plugin.error ?? `Plugin "${pluginId}" is invalid`);
  }

  const state = readPluginState();

  if (enabled) {
    const fingerprint = getPluginFingerprint(pluginId);
    if (!fingerprint) {
      throw new Error(`Reload plugins before enabling "${pluginId}"`);
    }
    state[pluginId] = {
      ...state[pluginId],
      enabled: true,
      approvedFingerprint: fingerprint,
      needsConfirmation: false,
    };
  } else {
    state[pluginId] = {
      ...state[pluginId],
      enabled: false,
      needsConfirmation: false,
    };
  }

  writePluginState(state);
  clearPluginRuntimeStatus(pluginId);
  return scanPlugins();
}
