import type { PluginsSnapshot } from "../plugins/types";

export const PLUGIN_CHANNELS = {
  list: "plugins:list",
  reload: "plugins:reload",
  setEnabled: "plugins:setEnabled",
  restart: "plugins:restart",
  setSetting: "plugins:setSetting",
  changed: "plugins:changed",
} as const;

export interface PluginsApi {
  list: () => Promise<PluginsSnapshot>;
  reload: () => Promise<PluginsSnapshot>;
  setEnabled: (
    pluginId: string,
    enabled: boolean,
  ) => Promise<PluginsSnapshot>;
  restart: (pluginId: string) => Promise<PluginsSnapshot>;
  setSetting: (
    pluginId: string,
    key: string,
    value: unknown,
  ) => Promise<PluginsSnapshot>;
  onChanged: (callback: (snapshot: PluginsSnapshot) => void) => () => void;
}
