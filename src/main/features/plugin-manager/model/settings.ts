import type {
  PluginInfo,
  PluginSettingValue,
} from "shared/plugins/types";
import { scanPlugins } from "./scan";
import { getCachedSnapshot } from "./snapshot";
import { readPluginState, writePluginState } from "./storage";

function getPluginForSettings(pluginId: string): PluginInfo | null {
  const snapshot = getCachedSnapshot() ?? scanPlugins();
  return snapshot.plugins.find((plugin) => plugin.id === pluginId) ?? null;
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
  const plugin = getPluginForSettings(pluginId);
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
  const plugin = getPluginForSettings(pluginId);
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

  const cachedPlugin = getCachedSnapshot()?.plugins.find(
    (item) => item.id === pluginId,
  );
  if (cachedPlugin) {
    cachedPlugin.settings = {
      ...cachedPlugin.settings,
      [key]: validated,
    };
  }
}
