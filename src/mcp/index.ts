import { Server } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import * as z from "zod";
import net from "node:net";
import crypto from "node:crypto";
import {
  getMcpChannelPath,
  MCP_METHODS,
  type McpPluginToolDescriptor,
  type McpRequestMessage,
  type McpResponseMessage,
} from "../shared/mcp/index.js";

function callApp(method: string, params?: any): Promise<any> {
  return new Promise((resolve, reject) => {
    const channelPath = getMcpChannelPath();
    const socket = net.connect(channelPath);
    const id = crypto.randomUUID();
    let buffer = "";

    const timer = setTimeout(() => {
      socket.destroy();
      reject(new Error("Application is closed or not responding (timeout)."));
    }, 10000);

    socket.on("connect", () => {
      const req: McpRequestMessage = { id, method: method as McpRequestMessage["method"], params };
      socket.write(JSON.stringify(req) + "\n");
    });

    socket.on("data", (data) => {
      buffer += data.toString("utf8");
      const lines = buffer.split("\n");
      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const res = JSON.parse(line) as McpResponseMessage;
          if (res.id === id) {
            clearTimeout(timer);
            socket.destroy();
            if (res.error) {
              reject(new Error(res.error));
            } else {
              resolve(res.result);
            }
            return;
          }
        } catch (e) {}
      }
    });

    socket.on("error", (_err) => {
      clearTimeout(timer);
      socket.destroy();
      reject(new Error("Application is closed. Please start Tempus first."));
    });
  });
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function textResult(text: string, isError = false) {
  return {
    content: [{ type: "text" as const, text }],
    ...(isError ? { isError: true } : {}),
  };
}

function formatToolResult(value: unknown): string {
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value, null, 2) ?? String(value);
  } catch {
    return String(value);
  }
}

const BUILTIN_TOOLS: McpPluginToolDescriptor[] = [
  {
    name: MCP_METHODS.listSessions,
    description: "List all focus sessions in Tempus",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: MCP_METHODS.addSession,
    description:
      "Create a new focus session with date/time fields and validations like the app form",
    inputSchema: {
      type: "object",
      properties: {
        activityId: {
          type: ["string", "null"],
          description: "Activity ID or null/empty",
        },
        title: { type: "string", description: "Session title" },
        description: { type: "string", description: "Session description" },
        startDate: {
          type: "string",
          pattern: "^\\d{4}-\\d{2}-\\d{2}$",
          description: "Start date format YYYY-MM-DD",
        },
        startTime: {
          type: "string",
          pattern: "^(?:[01]\\d|2[0-3]):[0-5]\\d$",
          description: "Start time format HH:mm",
        },
        endDate: {
          type: "string",
          pattern: "^\\d{4}-\\d{2}-\\d{2}$",
          description: "End date format YYYY-MM-DD",
        },
        endTime: {
          type: "string",
          pattern: "^(?:[01]\\d|2[0-3]):[0-5]\\d$",
          description: "End time format HH:mm",
        },
      },
      required: ["title", "startDate", "startTime", "endDate", "endTime"],
    },
  },
];

const addSessionArgsSchema = z.object({
  activityId: z.string().nullable().optional(),
  title: z.string(),
  description: z.string().optional(),
  startDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Start date format YYYY-MM-DD"),
  startTime: z
    .string()
    .regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, "Start time format HH:mm"),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "End date format YYYY-MM-DD"),
  endTime: z
    .string()
    .regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, "End time format HH:mm"),
});

function parseLocalDateTime(dateStr: string, timeStr: string): number {
  const [year, month, day] = dateStr.split("-").map(Number);
  const [hour, minute] = timeStr.split(":").map(Number);
  return new Date(year, month - 1, day, hour, minute, 0, 0).getTime();
}

function isBuiltinTool(name: string): boolean {
  return BUILTIN_TOOLS.some((tool) => tool.name === name);
}

async function handleBuiltinTool(name: string, rawArgs: unknown) {
  if (name === MCP_METHODS.listSessions) {
    try {
      const sessions = await callApp(MCP_METHODS.listSessions);
      return textResult(JSON.stringify(sessions, null, 2));
    } catch (err) {
      return textResult(`Error: ${errorMessage(err)}`, true);
    }
  }

  if (name === MCP_METHODS.addSession) {
    const parsed = addSessionArgsSchema.safeParse(rawArgs ?? {});
    if (!parsed.success) {
      const details = parsed.error.issues
        .map((issue) => `${issue.path.join(".") || "arguments"}: ${issue.message}`)
        .join("; ");
      return textResult(`Validation error: ${details}`, true);
    }
    const {
      activityId,
      title,
      description,
      startDate,
      startTime,
      endDate,
      endTime,
    } = parsed.data;

    try {
      const startedAt = parseLocalDateTime(startDate, startTime);
      const endedAt = parseLocalDateTime(endDate, endTime);

      if (endedAt <= startedAt) {
        return textResult(
          "Validation error: End time must be after start time.",
          true,
        );
      }
      if (endedAt > Date.now()) {
        return textResult(
          "Validation error: End time cannot be in the future.",
          true,
        );
      }

      const dto = {
        activityId: activityId || null,
        title: title || "Untitled session",
        description: description || undefined,
        startedAt,
        endedAt,
      };

      const created = await callApp(MCP_METHODS.addSession, dto);
      return textResult(
        `Session created successfully:\n${JSON.stringify(created, null, 2)}`,
      );
    } catch (err) {
      return textResult(`Error: ${errorMessage(err)}`, true);
    }
  }

  return textResult(`Error: Unknown built-in tool "${name}"`, true);
}

function parsePluginTools(raw: unknown): McpPluginToolDescriptor[] {
  if (raw === null || typeof raw !== "object") return [];
  const tools = (raw as { tools?: unknown }).tools;
  if (!Array.isArray(tools)) return [];

  const result: McpPluginToolDescriptor[] = [];
  for (const item of tools) {
    if (item === null || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    if (typeof record.name !== "string" || record.name.length === 0) continue;
    if (typeof record.description !== "string") continue;
    const rawSchema = record.inputSchema;
    const inputSchema =
      rawSchema !== null &&
      typeof rawSchema === "object" &&
      !Array.isArray(rawSchema)
        ? (rawSchema as Record<string, unknown>)
        : { type: "object", properties: {} };
    result.push({
      name: record.name,
      description: record.description,
      inputSchema,
    });
  }
  return result;
}

let mcpServer: Server | null = null;
let cachedPluginTools: McpPluginToolDescriptor[] = [];
let subscriptionSocket: net.Socket | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

function toolsSignature(tools: McpPluginToolDescriptor[]): string {
  return JSON.stringify(tools);
}

function sendToolListChanged(): void {
  const server = mcpServer;
  if (!server) return;
  try {
    void Promise.resolve(server.sendToolListChanged()).catch(() => {
      // Client may not be initialized yet; errors here are harmless.
    });
  } catch {
    // Same as above: no active client connection to notify.
  }
}

function applyPluginTools(
  tools: McpPluginToolDescriptor[],
  notify: boolean,
): void {
  const changed = toolsSignature(tools) !== toolsSignature(cachedPluginTools);
  cachedPluginTools = tools;
  if (changed && notify) {
    sendToolListChanged();
  }
}

async function fetchPluginTools(): Promise<McpPluginToolDescriptor[]> {
  try {
    const result = await callApp(MCP_METHODS.listPluginTools);
    const tools = parsePluginTools(result);
    applyPluginTools(tools, false);
    return tools;
  } catch {
    return cachedPluginTools;
  }
}

function scheduleSubscriptionRetry(): void {
  if (reconnectTimer) return;
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    connectSubscription();
  }, 1000);
  reconnectTimer.unref?.();
}

function connectSubscription(): void {
  let socket: net.Socket;
  try {
    socket = net.connect(getMcpChannelPath());
  } catch {
    scheduleSubscriptionRetry();
    return;
  }
  subscriptionSocket = socket;
  socket.unref();

  let buffer = "";
  const subscribeId = crypto.randomUUID();
  const handleGone = () => {
    if (subscriptionSocket === socket) subscriptionSocket = null;
    if (cachedPluginTools.length > 0) {
      applyPluginTools([], true);
    }
    scheduleSubscriptionRetry();
  };

  socket.on("connect", () => {
    socket.write(
      JSON.stringify({
        id: subscribeId,
        method: MCP_METHODS.subscribePluginTools,
      }) + "\n",
    );
  });

  socket.on("data", (data) => {
    buffer += data.toString("utf8");
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.trim()) continue;
      let message: unknown;
      try {
        message = JSON.parse(line);
      } catch {
        continue;
      }
      if (message === null || typeof message !== "object") continue;
      const record = message as Record<string, unknown>;
      if (record.type === "plugin_tools_changed") {
        applyPluginTools(parsePluginTools(record), true);
        continue;
      }
      if (record.id === subscribeId && record.result !== undefined) {
        applyPluginTools(parsePluginTools(record.result), true);
      }
    }
  });

  socket.on("error", () => {
    // "close" follows and schedules a reconnect.
  });

  socket.on("close", handleGone);
}

function createServer(): Server {
  const server = new Server(
    { name: "tempus-mcp", version: "1.0.0" },
    { capabilities: { tools: { listChanged: true } } },
  );

  server.setRequestHandler("tools/list", async () => {
    const pluginTools = await fetchPluginTools();
    return { tools: [...BUILTIN_TOOLS, ...pluginTools] };
  });

  server.setRequestHandler("tools/call", async (request) => {
    const name = request.params.name;
    const args = request.params.arguments ?? {};
    if (isBuiltinTool(name)) {
      return handleBuiltinTool(name, args);
    }
    try {
      const result = await callApp(MCP_METHODS.callPluginTool, {
        name,
        arguments: args,
      });
      return textResult(formatToolResult(result));
    } catch (error) {
      return textResult(`Error: ${errorMessage(error)}`, true);
    }
  });

  mcpServer = server;
  return server;
}

void serveStdio(createServer);
connectSubscription();
console.error("Tempus MCP server running on stdio");
