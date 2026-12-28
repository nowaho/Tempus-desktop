import { ipcMain, shell } from "electron";
import { PLUGIN_CHANNELS } from "shared/ipc/plugins";
import { getPluginsDir } from "../model/storage";
import { subscribe } from "#/shared/db/change-emitter";
import {
  dispatchPluginAction,
  dispatchPluginCommand,
  notifyPluginSettingChanged,
} from "../model/host";
import {
  listPlugins,
  publishPluginsSnapshot,
  setPluginSettingValue as setPluginSetting,
} from "../model/manager";
import {
  reloadPlugins,
  restartPlugin,
  setPluginEnabled,
} from "../model/lifecycle";
import { getPluginContributions } from "../model/views";

function assertPluginId(pluginId: unknown): string {
  if (typeof pluginId !== "string" || pluginId.length === 0) {
    throw new Error("Plugin id must be a non-empty string");
  }
  return pluginId;
}

export function registerPluginIpcHandlers(): void {
  ipcMain.handle(PLUGIN_CHANNELS.list, () => listPlugins());
  ipcMain.handle(PLUGIN_CHANNELS.reload, () => reloadPlugins());
  ipcMain.handle(
    PLUGIN_CHANNELS.setEnabled,
    (_event, pluginId: unknown, enabled: unknown) => {
      if (typeof pluginId !== "string" || typeof enabled !== "boolean") {
        throw new Error("Invalid plugin state request");
      }
      return setPluginEnabled(pluginId, enabled);
    },
  );
  ipcMain.handle(PLUGIN_CHANNELS.restart, (_event, pluginId: unknown) =>
    restartPlugin(assertPluginId(pluginId)),
  );
  ipcMain.handle(
    PLUGIN_CHANNELS.setSetting,
    (_event, pluginId: unknown, key: unknown, value: unknown) => {
      const id = assertPluginId(pluginId);
      if (typeof key !== "string" || key.length === 0) {
        throw new Error("Setting key must be a non-empty string");
      }
      setPluginSetting(id, key, value);
      notifyPluginSettingChanged(id, key, value);
      return publishPluginsSnapshot();
    },
  );

  ipcMain.handle(PLUGIN_CHANNELS.getContributions, () =>
    getPluginContributions(),
  );
  ipcMain.handle(PLUGIN_CHANNELS.action, (_event, request: unknown) =>
    dispatchPluginAction(request),
  );
  ipcMain.handle(PLUGIN_CHANNELS.executeCommand, (_event, request: unknown) =>
    dispatchPluginCommand(request),
  );
  ipcMain.handle(PLUGIN_CHANNELS.openFolder, async () => {
    const folderPath = getPluginsDir();
    const error = await shell.openPath(folderPath);
    return {
      ok: !error,
      path: folderPath,
      error: error || undefined,
    };
  });

  // Renderer asks to be subscribed to plugin list changes before listening.
  ipcMain.on(PLUGIN_CHANNELS.changed, (event) => {
    subscribe(PLUGIN_CHANNELS.changed, event.sender);
  });

  // Renderer asks to be subscribed to plugin view snapshots before listening.
  ipcMain.on(PLUGIN_CHANNELS.viewChanged, (event) => {
    subscribe(PLUGIN_CHANNELS.viewChanged, event.sender);
  });
}
