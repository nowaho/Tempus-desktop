export const MCP_CHANNELS = {
  request: "mcp:request",
  response: "mcp:response",
  backgroundMode: "mcp:setBackgroundMode",
} as const;

export interface McpIpcApi {
  onRequest: (callback: (req: any) => void) => () => void;
  sendResponse: (res: any) => void;
  setBackgroundMode: (enabled: boolean) => void;
}
