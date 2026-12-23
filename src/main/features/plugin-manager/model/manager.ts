import fs from "node:fs";
import path from "node:path";
import { PLUGIN_CHANNELS } from "shared/ipc/plugins";
import type {
  PluginInfo,
  PluginManifest,
  PluginsSnapshot,
  PluginStatus,
} from "shared/plugins/types";
import { publish } from "#/shared/db/change-emitter";
import { formatManifestError, parsePluginManifest } from "./manifest";
import {
  computePluginFingerprint,
  getPluginsDir,
  readPluginState,
  writePluginState,
} from "./storage";

let cachedSnapshot: PluginsSnapshot | null = null;
const fingerprints = new Map<string, string>();

function invalidPluginInfo(
  folder: string,
  dir: string,
  error: string,
): PluginInfo {
  return {
    id: folder,
    name: folder,
    version: "",
    dir,
    status: "invalid",
    error,
    manifest: null,
    capabilities: [],
  };
}

function readPluginPackage(dir: string): {
  manifest: PluginManifest;
  fingerprint: string;
} {
  const manifestPath = path.join(dir, "manifest.json");
  const rawText = fs.readFileSync(manifestPath, "utf8");

  let raw: unknown;
  try {
    raw = JSON.parse(rawText);
  } catch (error) {
    throw new Error(
      `manifest.json is not valid JSON: ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  const manifest = parsePluginManifest(raw);
  const entryPath = path.join(dir, manifest.main);
  if (!fs.existsSync(entryPath)) {
    throw new Error(`Entry file "${manifest.main}" not found`);
  }

  const entrySource = fs.readFileSync(entryPath);
  return {
    manifest,
    fingerprint: computePluginFingerprint(manifest, entrySource),
  };
}

/**
 * Scan the plugins folder, validate manifests, and reconcile persisted state.
 */
function scanPlugins(): PluginsSnapshot {
  const pluginsDir = getPluginsDir();
  const state = readPluginState();
  let stateChanged = false;

  let entries: fs.Dirent[] = [];
  try {
    entries = fs.readdirSync(pluginsDir, { withFileTypes: true });
  } catch {
    entries = [];
  }

  const folders = entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort((left, right) => left.localeCompare(right));

  const seenIds = new Set<string>();
  const nextFingerprints = new Map<string, string>();
  const plugins: PluginInfo[] = [];

  for (const folder of folders) {
    const dir = path.join(pluginsDir, folder);

    let pkg: { manifest: PluginManifest; fingerprint: string };
    try {
      pkg = readPluginPackage(dir);
    } catch (error) {
      plugins.push(
        invalidPluginInfo(folder, dir, formatManifestError(error)),
      );
      continue;
    }

    const { manifest, fingerprint } = pkg;

    if (seenIds.has(manifest.id)) {
      plugins.push(
        invalidPluginInfo(
          folder,
          dir,
          `Duplicate plugin id "${manifest.id}"`,
        ),
      );
      continue;
    }
    seenIds.add(manifest.id);

    const existing = state[manifest.id];
    let status: PluginStatus;

    if (existing?.enabled) {
      if (existing.approvedFingerprint === fingerprint) {
        status = "enabled";
      } else {
        state[manifest.id] = {
          ...existing,
          enabled: false,
          needsConfirmation: true,
        };
        stateChanged = true;
        status = "needs-confirmation";
      }
    } else if (existing?.needsConfirmation) {
      status = "needs-confirmation";
    } else {
      status = "disabled";
    }

    nextFingerprints.set(manifest.id, fingerprint);

    plugins.push({
      id: manifest.id,
      name: manifest.name,
      version: manifest.version,
      ...(manifest.description !== undefined
        ? { description: manifest.description }
        : {}),
      dir,
      status,
      manifest,
      capabilities: manifest.capabilities,
    });
  }

  if (stateChanged) writePluginState(state);

  fingerprints.clear();
  for (const [id, fingerprint] of nextFingerprints) {
    fingerprints.set(id, fingerprint);
  }

  cachedSnapshot = { pluginsDir, plugins };
  return cachedSnapshot;
}

export function initializePluginManager(): PluginsSnapshot {
  return scanPlugins();
}

export function listPlugins(): PluginsSnapshot {
  return cachedSnapshot ?? scanPlugins();
}

export function getPluginInfo(pluginId: string): PluginInfo | null {
  return (
    listPlugins().plugins.find((plugin) => plugin.id === pluginId) ?? null
  );
}

export function reloadPlugins(): PluginsSnapshot {
  return scanPlugins();
}

export function publishPluginsSnapshot(
  snapshot?: PluginsSnapshot,
): PluginsSnapshot {
  const value = snapshot ?? cachedSnapshot ?? scanPlugins();
  publish(PLUGIN_CHANNELS.changed, value);
  return value;
}

export function isPluginEnabledInState(pluginId: string): boolean {
  return Boolean(readPluginState()[pluginId]?.enabled);
}

export function setPluginEnabled(
  pluginId: string,
  enabled: boolean,
): PluginsSnapshot {
  const snapshot = cachedSnapshot ?? scanPlugins();
  const plugin = snapshot.plugins.find((item) => item.id === pluginId);
  if (!plugin) {
    throw new Error(`Plugin "${pluginId}" not found`);
  }
  if (plugin.status === "invalid" || !plugin.manifest) {
    throw new Error(plugin.error ?? `Plugin "${pluginId}" is invalid`);
  }

  const state = readPluginState();

  if (enabled) {
    const fingerprint = fingerprints.get(pluginId);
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
  return scanPlugins();
}
