import type { PluginsSnapshot } from "../plugins/types";

export const PLUGIN_CHANNELS = {
  list: "plugins:list",
  reload: "plugins:reload",
  setEnabled: "plugins:setEnabled",
  changed: "plugins:changed",
} as const;

export interface PluginsApi {
  list: () => Promise<PluginsSnapshot>;
  reload: () => Promise<PluginsSnapshot>;
  setEnabled: (
    pluginId: string,
    enabled: boolean,
  ) => Promise<PluginsSnapshot>;
  onChanged: (callback: (snapshot: PluginsSnapshot) => void) => () => void;
}
