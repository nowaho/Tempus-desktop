export const MCP_CHANNELS = {
  backgroundMode: "mcp:setBackgroundMode",
} as const;

export interface McpIpcApi {
  setBackgroundMode: (enabled: boolean) => void;
}
