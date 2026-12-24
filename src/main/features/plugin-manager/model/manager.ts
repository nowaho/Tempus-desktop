import fs from "node:fs";
import path from "node:path";
import { PLUGIN_CHANNELS } from "shared/ipc/plugins";
import type {
  PluginInfo,
  PluginManifest,
  PluginsSnapshot,
  PluginSettingValue,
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

export type PluginRuntimeStatus =
  | "starting"
  | "active"
  | "stopping"
  | "crashed";

interface RuntimePluginState {
  status: PluginRuntimeStatus;
  error?: string;
}

let cachedSnapshot: PluginsSnapshot | null = null;
const fingerprints = new Map<string, string>();
const runtimeStates = new Map<string, RuntimePluginState>();
const pluginLogs = new Map<string, string[]>();
const MAX_PLUGIN_LOG_LINES = 200;

function logBufferFor(pluginId: string): string[] {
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

  const plugin = cachedSnapshot?.plugins.find((item) => item.id === pluginId);
  if (plugin) {
    plugin.logs = logs;
    publishPluginsSnapshot();
  }
}

export function clearPluginLogs(pluginId: string): void {
  const logs: string[] = [];
  pluginLogs.set(pluginId, logs);
  const plugin = cachedSnapshot?.plugins.find((item) => item.id === pluginId);
  if (plugin) plugin.logs = logs;
}

export function clearAllPluginLogs(): void {
  pluginLogs.clear();
}

function resolvePluginSettings(
  manifest: PluginManifest,
  stored: Record<string, unknown> | undefined,
): Record<string, PluginSettingValue> {
  const values: Record<string, PluginSettingValue> = {};
  for (const definition of manifest.contributes.settings) {
    const storedValue = stored?.[definition.key];
    if (storedValue !== undefined) {
      values[definition.key] = storedValue as PluginSettingValue;
    } else if (definition.default !== undefined) {
      values[definition.key] = definition.default;
    }
  }
  return values;
}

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
    settings: {},
    logs: logBufferFor(folder),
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
 * Runtime statuses from the host are layered over the persisted enabled state.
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
    let error: string | undefined;

    if (existing?.enabled) {
      if (existing.approvedFingerprint === fingerprint) {
        const runtime = runtimeStates.get(manifest.id);
        if (runtime) {
          status = runtime.status;
          error = runtime.error;
        } else {
          status = "starting";
        }
      } else {
        state[manifest.id] = {
          ...existing,
          enabled: false,
          needsConfirmation: true,
        };
        stateChanged = true;
        runtimeStates.delete(manifest.id);
        status = "needs-confirmation";
      }
    } else if (existing?.needsConfirmation) {
      runtimeStates.delete(manifest.id);
      status = "needs-confirmation";
    } else {
      runtimeStates.delete(manifest.id);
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
      ...(error !== undefined ? { error } : {}),
      manifest,
      capabilities: manifest.capabilities,
      settings: resolvePluginSettings(manifest, existing?.settings),
      logs: logBufferFor(manifest.id),
    });
  }

  for (const pluginId of [...runtimeStates.keys()]) {
    if (!seenIds.has(pluginId)) runtimeStates.delete(pluginId);
  }
  for (const pluginId of [...pluginLogs.keys()]) {
    if (!seenIds.has(pluginId)) pluginLogs.delete(pluginId);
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
  runtimeStates.clear();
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

export function reloadPluginScan(): PluginsSnapshot {
  return scanPlugins();
}

export function clearRuntimeStates(): void {
  runtimeStates.clear();
}

export function clearPluginRuntimeStatus(pluginId: string): void {
  runtimeStates.delete(pluginId);
}

export function setPluginRuntimeStatus(
  pluginId: string,
  status: PluginRuntimeStatus,
  error?: string,
): PluginsSnapshot {
  const snapshot = cachedSnapshot ?? scanPlugins();
  const plugin = snapshot.plugins.find((item) => item.id === pluginId);
  if (!plugin) return snapshot;

  runtimeStates.set(
    pluginId,
    error !== undefined ? { status, error } : { status },
  );
  plugin.status = status;
  if (error !== undefined) {
    plugin.error = error;
  } else {
    delete plugin.error;
  }

  publish(PLUGIN_CHANNELS.changed, snapshot);
  return snapshot;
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

export function setPluginEnabledState(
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
  runtimeStates.delete(pluginId);
  return scanPlugins();
}

function assertValidSettingValue(
  pluginId: string,
  key: string,
  type: "number" | "string" | "boolean",
  value: unknown,
): PluginSettingValue {
  if (type === "number") {
    if (typeof value !== "number" || !Number.isFinite(value)) {
      throw new Error(
        `Setting "${key}" of plugin "${pluginId}" must be a finite number`,
      );
    }
    return value;
  }
  if (type === "boolean") {
    if (typeof value !== "boolean") {
      throw new Error(
        `Setting "${key}" of plugin "${pluginId}" must be a boolean`,
      );
    }
    return value;
  }
  if (typeof value !== "string") {
    throw new Error(
      `Setting "${key}" of plugin "${pluginId}" must be a string`,
    );
  }
  return value;
}

export function getPluginSettingValue(pluginId: string, key: string): unknown {
  const plugin = getPluginInfo(pluginId);
  if (!plugin?.manifest) {
    throw new Error(`Plugin "${pluginId}" is not available`);
  }

  const definition = plugin.manifest.contributes.settings.find(
    (setting) => setting.key === key,
  );
  if (!definition) {
    throw new Error(`Plugin "${pluginId}" has no setting "${key}"`);
  }

  const stored = readPluginState()[pluginId]?.settings;
  if (stored && Object.prototype.hasOwnProperty.call(stored, key)) {
    return stored[key];
  }
  return definition.default;
}

export function setPluginSettingValue(
  pluginId: string,
  key: string,
  value: unknown,
): void {
  const plugin = getPluginInfo(pluginId);
  if (!plugin?.manifest) {
    throw new Error(`Plugin "${pluginId}" is not available`);
  }

  const definition = plugin.manifest.contributes.settings.find(
    (setting) => setting.key === key,
  );
  if (!definition) {
    throw new Error(`Plugin "${pluginId}" has no setting "${key}"`);
  }

  const validated = assertValidSettingValue(
    pluginId,
    key,
    definition.type,
    value,
  );

  const state = readPluginState();
  state[pluginId] = {
    ...state[pluginId],
    settings: {
      ...state[pluginId]?.settings,
      [key]: validated,
    },
  };
  writePluginState(state);

  const cachedPlugin = cachedSnapshot?.plugins.find(
    (item) => item.id === pluginId,
  );
  if (cachedPlugin) {
    cachedPlugin.settings = {
      ...cachedPlugin.settings,
      [key]: validated,
    };
  }
}
