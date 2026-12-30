import { z } from "zod";
import { randomUUID } from "node:crypto";
import { connect } from "node:net";
import {
  MCP_METHODS,
  type McpRequestMessage,
  type McpResponseMessage,
  type McpPluginToolDescriptor,
  type McpPluginToolsChangedMessage,
} from "../shared/mcp/index.js";
import { getMcpChannelPath, readLines } from "./socket.js";

const TIMEOUT_MS = 10_000;

function openRequest(
  request: McpRequestMessage,
  receive: (message: McpResponseMessage | McpPluginToolsChangedMessage) => void,
) {
  const socket = connect(getMcpChannelPath());
  socket.setTimeout(TIMEOUT_MS, () =>
    socket.destroy(new Error("Tempus is not responding.")),
  );
  socket.once("connect", () => socket.write(JSON.stringify(request) + "\n"));
  readLines(socket, (line) => {
    try {
      const message = JSON.parse(line);
      if (message.type === "plugin_tools_changed" || message.id === request.id)
        receive(message);
    } catch (error) {
      socket.destroy(error instanceof Error ? error : new Error(String(error)));
    }
  });
  return socket;
}

export function callApp(
  method: McpRequestMessage["method"],
  params?: McpRequestMessage["params"],
): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const socket = openRequest(
      { id: randomUUID(), method, params },
      (message) => {
        if ("type" in message) return;
        socket.destroy();
        if (message.error) reject(new Error(message.error));
        else resolve(message.result);
      },
    );
    socket.once("error", (error: NodeJS.ErrnoException) => {
      reject(
        error.code === "ENOENT" || error.code === "ECONNREFUSED"
          ? new Error("Please start Tempus first.")
          : error,
      );
    });
    socket.once("close", () =>
      reject(new Error("Tempus closed the connection before replying.")),
    );
  });
}

const snapshotSchema = z.object({
  tools: z.array(
    z.object({
      name: z.string().min(1),
      description: z.string(),
      inputSchema: z.record(z.string(), z.unknown()),
    }),
  ),
});

// The subscription starts with a full snapshot, so no separate list request can race it.
export function watchPluginTools(
  update: (tools: McpPluginToolDescriptor[]) => void,
) {
  function subscribe() {
    const socket = openRequest(
      { id: randomUUID(), method: MCP_METHODS.subscribePluginTools },
      (message) => {
        const snapshot = snapshotSchema.safeParse(
          "type" in message ? message : message.result,
        );
        if (!snapshot.success) {
          socket.destroy();
          return;
        }
        socket.setTimeout(0);
        update(snapshot.data.tools);
      },
    );
    socket.unref();
    socket.on("error", () => socket.destroy());
    socket.once("close", () => {
      update([]);
      setTimeout(subscribe, 1000).unref();
    });
  }
  subscribe();
}
