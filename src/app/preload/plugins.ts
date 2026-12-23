import { ipcRenderer, type IpcRendererEvent } from "electron";
import { PLUGIN_CHANNELS, type PluginsApi } from "shared/ipc/plugins";
import type { PluginsSnapshot } from "shared/plugins/types";

export const pluginsApi: PluginsApi = {
  list: () => ipcRenderer.invoke(PLUGIN_CHANNELS.list),
  reload: () => ipcRenderer.invoke(PLUGIN_CHANNELS.reload),
  setEnabled: (pluginId: string, enabled: boolean) =>
    ipcRenderer.invoke(PLUGIN_CHANNELS.setEnabled, pluginId, enabled),
  restart: (pluginId: string) =>
    ipcRenderer.invoke(PLUGIN_CHANNELS.restart, pluginId),
  setSetting: (pluginId: string, key: string, value: unknown) =>
    ipcRenderer.invoke(PLUGIN_CHANNELS.setSetting, pluginId, key, value),
  onChanged: (callback: (snapshot: PluginsSnapshot) => void) => {
    // Ask main to subscribe this renderer before listening for events.
    ipcRenderer.send(PLUGIN_CHANNELS.changed);
    const listener = (
      _event: IpcRendererEvent,
      snapshot: PluginsSnapshot,
    ) => callback(snapshot);
    ipcRenderer.on(PLUGIN_CHANNELS.changed, listener);
    return () => {
      ipcRenderer.removeListener(PLUGIN_CHANNELS.changed, listener);
    };
  },
};
