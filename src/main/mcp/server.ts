import net from "node:net";
import fs from "node:fs";
import { ipcMain } from "electron";
import { getMcpChannelPath } from "shared/mcp";
import type {
  McpPluginToolCallParams,
  McpPluginToolsChangedMessage,
  McpRequestMessage,
  McpResponseMessage,
} from "shared/mcp";
import { MCP_CHANNELS } from "shared/ipc/mcp";
import { getAllSessions, createSession } from "#/entities/session/model/repository";
import { dispatchPluginMcpTool } from "#/features/plugin-manager/model/host";
import {
  listMcpTools,
  subscribeMcpToolsChanged,
} from "#/features/plugin-manager/model/mcp";
import { registerMcpIntegrationHandlers } from "./integration";

let mcpServer: net.Server | null = null;
let backgroundMcpEnabled = false;
const toolSubscribers = new Set<net.Socket>();
let toolsListenerRegistered = false;

export function getBackgroundMcpEnabled(): boolean {
  return backgroundMcpEnabled;
}

function broadcastPluginToolsChanged(): void {
  if (toolSubscribers.size === 0) return;
  const message: McpPluginToolsChangedMessage = {
    type: "plugin_tools_changed",
    tools: listMcpTools(),
  };
  const payload = `${JSON.stringify(message)}\n`;
  for (const socket of [...toolSubscribers]) {
    if (socket.destroyed || !socket.writable) {
      toolSubscribers.delete(socket);
      continue;
    }
    try {
      socket.write(payload);
    } catch {
      toolSubscribers.delete(socket);
    }
  }
}

export function startMcpServer(): void {
  const channelPath = getMcpChannelPath();

  if (!toolsListenerRegistered) {
    toolsListenerRegistered = true;
    subscribeMcpToolsChanged(broadcastPluginToolsChanged);
  }

  if (process.platform !== "win32") {
    try {
      if (fs.existsSync(channelPath)) {
        fs.unlinkSync(channelPath);
      }
    } catch (err) {
      console.error("Failed to remove old Unix socket:", err);
    }
  }

  mcpServer = net.createServer((socket) => {
    let buffer = "";

    socket.on("close", () => {
      toolSubscribers.delete(socket);
    });

    socket.on("data", async (data) => {
      buffer += data.toString("utf8");
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? ""; // keep incomplete line

      for (const line of lines) {
        if (!line.trim()) continue;
        let req: McpRequestMessage;
        try {
          req = JSON.parse(line) as McpRequestMessage;
        } catch (err) {
          socket.write(
            JSON.stringify({
              error: err instanceof Error ? err.message : String(err),
            }) + "\n",
          );
          continue;
        }

        if (req.method === "subscribe_plugin_tools") {
          toolSubscribers.add(socket);
          const res: McpResponseMessage = {
            id: req.id,
            result: { tools: listMcpTools() },
          };
          socket.write(JSON.stringify(res) + "\n");
          continue;
        }

        const res = await handleClientRequest(req);
        if (!socket.destroyed && socket.writable) {
          socket.write(JSON.stringify(res) + "\n");
        }
      }
    });

    socket.on("error", (err) => {
      console.error("MCP socket error:", err);
    });
  });

  mcpServer.listen(channelPath, () => {
    console.log("MCP IPC server listening on:", channelPath);
    if (process.platform !== "win32") {
      try {
        fs.chmodSync(channelPath, 0o600);
      } catch (e) {
        console.error("Failed to set socket permissions:", e);
      }
    }
  });

  mcpServer.on("error", (err) => {
    console.error("MCP server error:", err);
  });

  ipcMain.on(MCP_CHANNELS.backgroundMode, (_event, enabled: boolean) => {
    backgroundMcpEnabled = Boolean(enabled);
  });

  registerMcpIntegrationHandlers();
}

async function handleClientRequest(
  req: McpRequestMessage,
): Promise<McpResponseMessage> {
  try {
    let result: any = null;
    if (req.method === "list_sessions") {
      const paged = getAllSessions();
      result = paged.items;
    } else if (req.method === "add_session") {
      result = createSession(req.params);
    } else if (req.method === "list_plugin_tools") {
      result = { tools: listMcpTools() };
    } else if (req.method === "call_plugin_tool") {
      const params = req.params as Partial<McpPluginToolCallParams> | undefined;
      if (
        params === null ||
        typeof params !== "object" ||
        typeof params.name !== "string"
      ) {
        throw new Error("call_plugin_tool requires params.name");
      }
      result = await dispatchPluginMcpTool({
        name: params.name,
        arguments: params.arguments,
      });
    } else {
      throw new Error(`Unknown MCP method: ${req.method}`);
    }
    return { id: req.id, result };
  } catch (error) {
    return {
      id: req.id,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}
