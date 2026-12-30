import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import type { McpPluginToolDescriptor } from "../shared/mcp/index.js";
import { watchPluginTools } from "./client.js";
import { createPluginRegistry, registerSessionTools } from "./tools.js";

let snapshot: McpPluginToolDescriptor[] = [];
let syncTools: ReturnType<typeof createPluginRegistry> | undefined;
const ready = new Promise<void>((resolve) => {
  watchPluginTools((tools) => {
    snapshot = tools;
    syncTools?.(tools);
    resolve();
  });
});

serveStdio(async () => {
  await ready;
  const server = new McpServer({ name: "tempus-mcp", version: "1.0.0" });
  registerSessionTools(server);
  syncTools = createPluginRegistry(server);
  syncTools(snapshot);
  return server;
});
