import type { PluginActionRequest, PluginsSnapshot } from "../plugins/types";
import type { PluginContributions } from "../plugins/ui";

export const PLUGIN_CHANNELS = {
  list: "plugins:list",
  reload: "plugins:reload",
  setEnabled: "plugins:setEnabled",
  restart: "plugins:restart",
  setSetting: "plugins:setSetting",
  changed: "plugins:changed",
  getContributions: "plugins:get-contributions",
  viewChanged: "plugins:view-changed",
  action: "plugins:action",
  executeCommand: "plugins:execute-command",
  openFolder: "plugins:openFolder",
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
  getContributions: () => Promise<PluginContributions>;
  onViewChanged: (
    callback: (contributions: PluginContributions) => void,
  ) => () => void;
  dispatchAction: (request: PluginActionRequest) => Promise<unknown>;
  executeCommand: (
    pluginId: string,
    commandId: string,
    args?: unknown,
  ) => Promise<unknown>;
  openFolder: () => Promise<{
    ok: boolean;
    path: string;
    error?: string;
  }>;
}
