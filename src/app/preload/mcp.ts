import { ipcRenderer } from "electron";
import { MCP_CHANNELS } from "shared/ipc/mcp";
import type { McpIpcApi } from "shared/ipc/mcp";

export const mcpApi: McpIpcApi = {
  setBackgroundMode: (enabled) => {
    ipcRenderer.send(MCP_CHANNELS.backgroundMode, enabled);
  },
};
