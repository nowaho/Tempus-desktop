import type { PluginsApi } from "shared/ipc/plugins";

export const pluginsApi: PluginsApi = {
  list: () => window.electron.plugins.list(),
  reload: () => window.electron.plugins.reload(),
  setEnabled: (pluginId, enabled) =>
    window.electron.plugins.setEnabled(pluginId, enabled),
  restart: (pluginId) => window.electron.plugins.restart(pluginId),
  setSetting: (pluginId, key, value) =>
    window.electron.plugins.setSetting(pluginId, key, value),
  onChanged: (callback) => window.electron.plugins.onChanged(callback),
};
