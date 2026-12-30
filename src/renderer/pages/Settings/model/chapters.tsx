import { Appearance } from "@/widgets/Appearance";
import type { ComponentType } from "react";
import { FastStartPreference } from "@/widgets/FastStartPreference";
import { SessionsPreference } from "@/widgets/SessionsPreference";
import { McpPreference } from "@/widgets/McpPreference";
import { PluginsPreference } from "@/widgets/PluginsPreference";
import { ShortcutSettings, TimerWindowSettings } from "@/features/settings";

export interface SettingsChapterConfig {
  id: string;
  title: string;
  Widget: ComponentType;
}

export const settingsChapters: readonly SettingsChapterConfig[] = [
  { id: "fast-start", title: "Fast start", Widget: FastStartPreference },
  { id: "sessions", title: "Sessions", Widget: SessionsPreference },
  { id: "appearance", title: "Appearance", Widget: Appearance },
  { id: "mini-timer", title: "Mini timer", Widget: TimerWindowSettings },
  { id: "shortcuts", title: "Shortcuts", Widget: ShortcutSettings },
  { id: "mcp", title: "MCP Agent", Widget: McpPreference },
  { id: "plugins", title: "Plugins", Widget: PluginsPreference },
];
