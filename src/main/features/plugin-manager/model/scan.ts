import fs from "node:fs";
import path from "node:path";
import type {
  PluginInfo,
  PluginManifest,
  PluginsSnapshot,
  PluginSettingValue,
  PluginStatus,
} from "shared/plugins/types";
import { resolveActivityIcons } from "./activity-icons";
import { formatManifestError, parsePluginManifest } from "./manifest";
import {
  logBufferFor,
  prunePluginLogs,
} from "./logs";
import {
  clearPluginRuntimeStatus,
  getRuntimeState,
  pruneRuntimeStates,
} from "./runtime-state";
import {
  replaceFingerprints,
  setCachedSnapshot,
} from "./snapshot";
import {
  computePluginFingerprint,
  getPluginsDir,
  readPluginState,
  writePluginState,
} from "./storage";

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

  const parsed = parsePluginManifest(raw);
  const manifest: PluginManifest = {
    ...parsed,
    contributes: {
      ...parsed.contributes,
      activityIcons: resolveActivityIcons(dir, parsed.contributes.activityIcons),
    },
  };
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
export function scanPlugins(): PluginsSnapshot {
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
        const runtime = getRuntimeState(manifest.id);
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
        clearPluginRuntimeStatus(manifest.id);
        status = "needs-confirmation";
      }
    } else if (existing?.needsConfirmation) {
      clearPluginRuntimeStatus(manifest.id);
      status = "needs-confirmation";
    } else {
      clearPluginRuntimeStatus(manifest.id);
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

  pruneRuntimeStates(seenIds);
  prunePluginLogs(seenIds);

  if (stateChanged) writePluginState(state);

  replaceFingerprints(nextFingerprints);

  return setCachedSnapshot({ pluginsDir, plugins });
}
