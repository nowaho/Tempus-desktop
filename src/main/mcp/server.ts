import net from "node:net";
import fs from "node:fs";
import { ipcMain } from "electron";
import { z } from "zod";
import { MCP_METHODS } from "shared/mcp";
import { getMcpChannelPath, readLines } from "../../mcp/socket";
import type {
  McpPluginToolsChangedMessage,
  McpResponseMessage,
} from "shared/mcp";
import { MCP_CHANNELS } from "shared/ipc/mcp";
import {
  getAllSessions,
  createSession,
} from "#/entities/session/model/repository";
import { dispatchPluginMcpTool } from "#/features/plugin-manager/model/host";
import {
  listMcpTools,
  subscribeMcpToolsChanged,
} from "#/features/plugin-manager/model/mcp";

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
    socket.on("close", () => toolSubscribers.delete(socket));
    readLines(socket, (line) => {
      void respond(socket, line).catch((error) => {
        console.error("MCP response failed:", error);
        socket.destroy();
      });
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
}

const requestSchema = z.object({
  id: z.string(),
  method: z.string(),
  params: z.unknown().optional(),
});

const sessionSchema = z.object({
  activityId: z.string().nullable(),
  title: z.string(),
  description: z.string().optional(),
  startedAt: z.int(),
  endedAt: z.int(),
});

const pluginCallSchema = z.object({
  name: z.string().min(1),
  arguments: z.record(z.string(), z.unknown()).optional(),
});

function dispatch(
  socket: net.Socket,
  { method, params }: z.infer<typeof requestSchema>,
): unknown {
  switch (method) {
    case MCP_METHODS.listSessions:
      return getAllSessions().items;
    case MCP_METHODS.addSession: {
      const session = sessionSchema.parse(params);
      if (
        session.endedAt <= session.startedAt ||
        session.endedAt > Date.now()
      ) {
        throw new Error("Invalid session time range.");
      }
      return createSession(session);
    }
    case MCP_METHODS.subscribePluginTools:
      toolSubscribers.add(socket);
      return { tools: listMcpTools() };
    case MCP_METHODS.listPluginTools:
      return { tools: listMcpTools() };
    case MCP_METHODS.callPluginTool:
      return dispatchPluginMcpTool(pluginCallSchema.parse(params));
    default:
      throw new Error("Unknown MCP method: " + method);
  }
}

async function respond(socket: net.Socket, line: string) {
  let id = "";
  let payload: string;
  try {
    const request = requestSchema.parse(JSON.parse(line));
    id = request.id;
    const result = await dispatch(socket, request);
    payload = JSON.stringify({ id, result } satisfies McpResponseMessage);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    payload = JSON.stringify({
      id,
      error: message,
    } satisfies McpResponseMessage);
  }
  if (socket.writable) socket.write(payload + "\n");
}
