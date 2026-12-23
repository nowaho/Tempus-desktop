import type { DbApi } from "./db";
import type { WindowMenuApi } from "./window";
import type { McpIpcApi } from "./mcp";
import type { PluginsApi } from "./plugins";

export interface ElectronApi {
  menu: WindowMenuApi;
  db: DbApi;
  mcp: McpIpcApi;
  plugins: PluginsApi;
}
