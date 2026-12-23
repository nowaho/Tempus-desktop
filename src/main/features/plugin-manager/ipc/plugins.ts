import { ipcMain } from "electron";
import { PLUGIN_CHANNELS } from "shared/ipc/plugins";
import { subscribe } from "#/shared/db/change-emitter";
import {
  listPlugins,
  reloadPlugins,
  setPluginEnabled,
} from "../model/manager";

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

  // Renderer asks to be subscribed to plugin list changes before listening.
  ipcMain.on(PLUGIN_CHANNELS.changed, (event) => {
    subscribe(PLUGIN_CHANNELS.changed, event.sender);
  });
}
