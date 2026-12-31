import type { ComponentType } from "react";
import {
  Appearance,
  FastStartPreference,
  SessionsPreference,
  McpPreference,
  DataPreference,
  PluginsPreference,
  ShortcutSettings,
  TimerWindowSettings,
} from "@/widgets/settings";

export interface SettingsChapterConfig {
  id: string;
  title: string;
  Widget: ComponentType;
}

export const settingsChapters: readonly SettingsChapterConfig[] = [
  { id: "fast-start", title: "Fast start", Widget: FastStartPreference },
  { id: "sessions", title: "Sessions", Widget: SessionsPreference },
  { id: "data", title: "Import & export", Widget: DataPreference },
  { id: "mini-timer", title: "Mini timer", Widget: TimerWindowSettings },
  { id: "appearance", title: "Appearance", Widget: Appearance },
  { id: "shortcuts", title: "Shortcuts", Widget: ShortcutSettings },
  { id: "mcp", title: "MCP Agent", Widget: McpPreference },
  { id: "plugins", title: "Plugins", Widget: PluginsPreference },
];
