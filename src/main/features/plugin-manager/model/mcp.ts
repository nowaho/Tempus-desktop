import type {
  McpPluginToolDescriptor,
} from "shared/mcp";
import type { PluginManifest } from "shared/plugins/types";
import {
  isPluginActive,
  listActivePluginManifests,
} from "./views";

/**
 * MCP tools whose handlers were registered by the plugin process via
 * `ctx.mcp.handle(...)`. Tools are exposed with a `<pluginId>__<name>` prefix.
 */
const handledToolsByPlugin = new Map<string, Set<string>>();

/** Listeners notified whenever the dynamic plugin tool list may have changed. */
const toolsChangedListeners = new Set<() => void>();

export function pluginMcpToolName(pluginId: string, toolName: string): string {
  return `${pluginId}__${toolName}`;
}

/** Split an externally visible `pluginId__toolName` into its parts. */
export function parsePluginMcpToolName(
  name: string,
): { pluginId: string; toolName: string } | null {
  const separator = name.indexOf("__");
  if (separator <= 0) return null;
  const pluginId = name.slice(0, separator);
  const toolName = name.slice(separator + 2);
  if (pluginId.length === 0 || toolName.length === 0) return null;
  return { pluginId, toolName };
}

export function subscribeMcpToolsChanged(listener: () => void): () => void {
  toolsChangedListeners.add(listener);
  return () => {
    toolsChangedListeners.delete(listener);
  };
}

function notifyMcpToolsChanged(): void {
  for (const listener of [...toolsChangedListeners]) {
    try {
      listener();
    } catch (error) {
      console.error("[plugins] MCP tools listener failed:", error);
    }
  }
}

export function registerPluginMcpTool(
  pluginId: string,
  toolName: string,
): void {
  let handled = handledToolsByPlugin.get(pluginId);
  if (!handled) {
    handled = new Set();
    handledToolsByPlugin.set(pluginId, handled);
  }
  const changed = !handled.has(toolName);
  handled.add(toolName);
  if (changed && isPluginActive(pluginId)) {
    notifyMcpToolsChanged();
  }
}

/**
 * Called after `activate` finishes: tools handled during startup become visible
 * only now that the plugin is marked active.
 */
export function notifyActivePluginMcpTools(pluginId: string): void {
  if (!isPluginActive(pluginId)) return;
  const handled = handledToolsByPlugin.get(pluginId);
  if (handled && handled.size > 0) {
    notifyMcpToolsChanged();
  }
}

/** Remove every handled MCP tool and notify subscribers when needed. */
export function clearPluginMcpTools(pluginId: string): void {
  const removed = handledToolsByPlugin.delete(pluginId);
  if (removed) notifyMcpToolsChanged();
}

export function isPluginMcpToolHandled(
  pluginId: string,
  toolName: string,
): boolean {
  return handledToolsByPlugin.get(pluginId)?.has(toolName) ?? false;
}

function inputSchemaFor(
  tool: PluginManifest["contributes"]["mcpTools"][number],
): Record<string, unknown> {
  return tool.inputSchema ?? { type: "object", properties: {} };
}

/** All MCP tools currently exposed by active plugins. */
export function listMcpTools(): McpPluginToolDescriptor[] {
  const tools: McpPluginToolDescriptor[] = [];
  for (const manifest of listActivePluginManifests()) {
    const handled = handledToolsByPlugin.get(manifest.id);
    if (!handled || handled.size === 0) continue;
    for (const tool of manifest.contributes.mcpTools) {
      if (!handled.has(tool.name)) continue;
      tools.push({
        name: pluginMcpToolName(manifest.id, tool.name),
        description: tool.description,
        inputSchema: inputSchemaFor(tool),
      });
    }
  }
  return tools;
}
