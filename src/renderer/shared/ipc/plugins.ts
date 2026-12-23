import type { PluginsApi } from "shared/ipc/plugins";

export const pluginsApi: PluginsApi = {
  list: () => window.electron.plugins.list(),
  reload: () => window.electron.plugins.reload(),
  setEnabled: (pluginId, enabled) =>
    window.electron.plugins.setEnabled(pluginId, enabled),
  onChanged: (callback) => window.electron.plugins.onChanged(callback),
};
