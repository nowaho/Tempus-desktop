import type { PluginsSnapshot } from "shared/plugins/types";
import {
  killAllPlugins,
  startPlugin,
  stopAllPlugins,
  stopPlugin,
} from "./host";
import {
  clearRuntimeStates,
  getPluginInfo,
  isPluginEnabledInState,
  listPlugins,
  publishPluginsSnapshot,
  reloadPluginScan,
  setPluginEnabledState,
} from "./manager";

async function startEnabledPlugins(snapshot: PluginsSnapshot): Promise<void> {
  const enabled = snapshot.plugins.filter(
    (plugin) => plugin.status === "starting" && plugin.manifest !== null,
  );
  await Promise.allSettled(
    enabled.map((plugin) => startPlugin(plugin.id)),
  );
}

/**
 * Scan the plugins folder synchronously so the settings UI has data right
 * away, then activate enabled plugins without blocking window creation.
 */
export function initializePluginManager(): PluginsSnapshot {
  clearRuntimeStates();
  const snapshot = reloadPluginScan();
  publishPluginsSnapshot(snapshot);
  void startEnabledPlugins(snapshot).then(() => {
    publishPluginsSnapshot();
  });
  return snapshot;
}

/** Stop running plugins, rescan the plugins folder, and start enabled ones. */
export async function reloadPlugins(): Promise<PluginsSnapshot> {
  await stopAllPlugins();
  clearRuntimeStates();
  const snapshot = reloadPluginScan();
  publishPluginsSnapshot(snapshot);
  await startEnabledPlugins(snapshot);
  const result = listPlugins();
  publishPluginsSnapshot(result);
  return result;
}

export async function setPluginEnabled(
  pluginId: string,
  enabled: boolean,
): Promise<PluginsSnapshot> {
  const plugin = getPluginInfo(pluginId);
  if (!plugin) {
    throw new Error(`Plugin "${pluginId}" not found`);
  }
  if (enabled && (plugin.status === "invalid" || !plugin.manifest)) {
    throw new Error(plugin.error ?? `Plugin "${pluginId}" is invalid`);
  }

  if (!enabled) {
    await stopPlugin(pluginId);
  }

  const snapshot = setPluginEnabledState(pluginId, enabled);
  publishPluginsSnapshot(snapshot);

  if (enabled) {
    const updated = snapshot.plugins.find((item) => item.id === pluginId);
    if (updated?.status === "starting") {
      await startPlugin(pluginId);
    }
  }

  const result = listPlugins();
  publishPluginsSnapshot(result);
  return result;
}

/** Restart one enabled plugin, e.g. after its process crashed. */
export async function restartPlugin(
  pluginId: string,
): Promise<PluginsSnapshot> {
  const plugin = getPluginInfo(pluginId);
  if (!plugin) {
    throw new Error(`Plugin "${pluginId}" not found`);
  }
  if (plugin.status === "invalid" || !plugin.manifest) {
    throw new Error(plugin.error ?? `Plugin "${pluginId}" is invalid`);
  }
  if (!isPluginEnabledInState(pluginId)) {
    throw new Error(`Plugin "${pluginId}" is disabled`);
  }

  await stopPlugin(pluginId);
  await startPlugin(pluginId);

  const result = listPlugins();
  publishPluginsSnapshot(result);
  return result;
}

/** Terminate all plugin processes during application shutdown. */
export function shutdownPlugins(): void {
  killAllPlugins();
  clearRuntimeStates();
}
