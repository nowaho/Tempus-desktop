import { PLUGIN_CHANNELS } from "shared/ipc/plugins";
import type { PluginInfo, PluginsSnapshot } from "shared/plugins/types";
import { publish } from "#/shared/db/change-emitter";

let cachedSnapshot: PluginsSnapshot | null = null;
const fingerprints = new Map<string, string>();

export function getCachedSnapshot(): PluginsSnapshot | null {
  return cachedSnapshot;
}

export function setCachedSnapshot(snapshot: PluginsSnapshot): PluginsSnapshot {
  cachedSnapshot = snapshot;
  return snapshot;
}

export function findCachedPlugin(
  pluginId: string,
): PluginInfo | undefined {
  return cachedSnapshot?.plugins.find((item) => item.id === pluginId);
}

export function getPluginFingerprint(pluginId: string): string | undefined {
  return fingerprints.get(pluginId);
}

export function replaceFingerprints(next: Map<string, string>): void {
  fingerprints.clear();
  for (const [id, fingerprint] of next) {
    fingerprints.set(id, fingerprint);
  }
}

export function publishSnapshot(snapshot: PluginsSnapshot): void {
  publish(PLUGIN_CHANNELS.changed, snapshot);
}
