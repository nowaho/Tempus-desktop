import type { PluginContext, PluginSettingValue } from "@tempus/plugin-sdk";
import {
  callMain,
  notifyMain,
} from "./host-transport";
import {
  getActionHandlers,
  getCommandHandlers,
  getEventHandlers,
  getMcpToolHandlers,
  getSettingsHandlers,
  type ActionHandler,
  type CommandHandler,
  type EventHandler,
  type McpToolHandler,
  type SettingsHandler,
} from "./host-state";

export function createContext(): PluginContext {
  return {
    events: {
      on(event, handler) {
        let handlers = getEventHandlers().get(event);
        if (!handlers) {
          handlers = new Set();
          getEventHandlers().set(event, handlers);
        }
        handlers.add(handler as EventHandler);
        notifyMain("events.on", { event });
      },
    },
    commands: {
      handle(commandId, handler) {
        getCommandHandlers().set(commandId, handler as CommandHandler);
        notifyMain("commands.handle", { commandId });
      },
    },
    actions: {
      on(actionId, handler) {
        if (typeof actionId !== "string" || actionId.length === 0) {
          throw new Error("Action id must be a non-empty string");
        }
        getActionHandlers().set(actionId, handler as ActionHandler);
      },
    },
    mcp: {
      handle(toolName, handler) {
        if (typeof toolName !== "string" || toolName.length === 0) {
          throw new Error("MCP tool name must be a non-empty string");
        }
        getMcpToolHandlers().set(toolName, handler as McpToolHandler);
        notifyMain("mcp.handle", { toolName });
      },
    },
    settings: {
      get<T extends PluginSettingValue = PluginSettingValue>(key: string) {
        return callMain<T>("settings.get", { key });
      },
      onChange(handler) {
        getSettingsHandlers().add(handler as SettingsHandler);
        notifyMain("settings.onChange", {});
      },
    },
    views: {
      async update(viewId, uiBlock) {
        await callMain("views.update", { viewId, block: uiBlock });
      },
    },
    stats: {
      hoursToday: () => callMain<number>("stats.hoursToday", {}),
    },
    sessions: {
      list: (query) => callMain("sessions.list", { query }),
      get: (id) => callMain("sessions.get", { id }),
      create: (dto) => callMain("sessions.create", { dto }),
      update: (id, dto) => callMain("sessions.update", { id, dto }),
      delete: (id) => callMain("sessions.delete", { id }),
    },
    pauses: {
      start: (sessionId) => callMain("pauses.start", { sessionId }),
      stop: (sessionId) => callMain("pauses.stop", { sessionId }),
    },
    activities: {
      list: (query) => callMain("activities.list", { query }),
      get: (id) => callMain("activities.get", { id }),
      create: (dto) => callMain("activities.create", { dto }),
      update: (id, dto) => callMain("activities.update", { id, dto }),
      delete: (id) => callMain("activities.delete", { id }),
    },
  };
}
