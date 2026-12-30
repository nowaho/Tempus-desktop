import { fromJsonSchema, type McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import {
  MCP_METHODS,
  type McpPluginToolDescriptor,
} from "../shared/mcp/index.js";
import { callApp } from "./client.js";

const date = z.iso.date().describe("Local date YYYY-MM-DD");
const time = z.iso.time({ precision: -1 }).describe("Local time HH:mm");
const sessionSchema = z.object({
  activityId: z.string().nullish(),
  title: z.string(),
  description: z.string().optional(),
  startDate: date,
  startTime: time,
  endDate: date,
  endTime: time,
});

async function toolResult(run: () => Promise<unknown>, prefix = "") {
  try {
    const value = await run();
    const text =
      typeof value === "string"
        ? value
        : (JSON.stringify(value, null, 2) ?? String(value));
    return { content: [{ type: "text" as const, text: prefix + text }] };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      isError: true,
      content: [{ type: "text" as const, text: "Error: " + message }],
    };
  }
}

export function registerSessionTools(server: McpServer) {
  server.registerTool(
    MCP_METHODS.listSessions,
    {
      description: "List all focus sessions in Tempus",
      inputSchema: z.object({}),
    },
    () => toolResult(() => callApp(MCP_METHODS.listSessions)),
  );

  server.registerTool(
    MCP_METHODS.addSession,
    {
      description:
        "Create a completed focus session using local dates and times",
      inputSchema: sessionSchema,
    },
    (args) =>
      toolResult(async () => {
        const startedAt = Date.parse(`${args.startDate}T${args.startTime}`);
        const endedAt = Date.parse(`${args.endDate}T${args.endTime}`);
        if (endedAt <= startedAt)
          throw new Error("End time must be after start time.");
        if (endedAt > Date.now())
          throw new Error("End time cannot be in the future.");
        return callApp(MCP_METHODS.addSession, {
          activityId: args.activityId || null,
          title: args.title || "Untitled session",
          description: args.description || undefined,
          startedAt,
          endedAt,
        });
      }, "Session created successfully:\n"),
  );
}

export function createPluginRegistry(server: McpServer) {
  const registered = new Map<
    string,
    { signature: string; remove: () => void }
  >();
  return (tools: McpPluginToolDescriptor[]) => {
    const names = new Set(tools.map((tool) => tool.name));
    for (const [name, tool] of registered) {
      if (!names.has(name)) {
        tool.remove();
        registered.delete(name);
      }
    }
    for (const tool of tools) {
      const { name, description } = tool;
      const signature = JSON.stringify(tool);
      const previous = registered.get(name);
      if (previous?.signature === signature) continue;
      previous?.remove();
      registered.delete(name);
      try {
        const inputSchema = fromJsonSchema<Record<string, unknown>>({
          ...tool.inputSchema,
          type: "object",
        });
        const handle = server.registerTool(
          name,
          { description, inputSchema },
          (args) =>
            toolResult(() =>
              callApp(MCP_METHODS.callPluginTool, { name, arguments: args }),
            ),
        );
        registered.set(name, { signature, remove: handle.remove });
      } catch (error) {
        console.error("Cannot register Tempus plugin tool", name, error);
      }
    }
  };
}
