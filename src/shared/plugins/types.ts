import type { Palette } from "../theme/palette";

export const PLUGIN_API_VERSION = 1 as const;

export const PLUGIN_CAPABILITIES = [
  "sessions:read",
  "sessions:write",
  "pauses:write",
  "activities:read",
  "activities:write",
] as const;

export type PluginCapability = (typeof PLUGIN_CAPABILITIES)[number];

export interface PluginCapabilityInfo {
  title: string;
  description: string;
}

export const PLUGIN_CAPABILITY_INFO: Record<
  PluginCapability,
  PluginCapabilityInfo
> = {
  "sessions:read": {
    title: "Read sessions",
    description: "List sessions and inspect their details and pauses.",
  },
  "sessions:write": {
    title: "Manage sessions",
    description: "Create, update, and delete sessions.",
  },
  "pauses:write": {
    title: "Manage pauses",
    description: "Start and stop pauses on sessions.",
  },
  "activities:read": {
    title: "Read activities",
    description: "List activities and inspect their details.",
  },
  "activities:write": {
    title: "Manage activities",
    description: "Create, update, and delete activities.",
  },
};

export type PluginSettingValue = number | string | boolean;

export interface PluginSettingDefinition {
  key: string;
  type: "number" | "string" | "boolean";
  label: string;
  description?: string;
  default?: PluginSettingValue;
}

export interface PluginViewContribution {
  id: string;
  slot: string;
  title?: string;
}

export interface PluginCommandContribution {
  id: string;
  title: string;
}

export interface PluginPageContribution {
  id: string;
  title: string;
  icon?: string;
  /** Show a navigation item for this page in the sidebar (default true). */
  sidebar?: boolean;
}

export interface PluginMcpToolContribution {
  /** Short tool name; exposed to MCP clients as `<pluginId>__<name>`. */
  name: string;
  description: string;
  /** JSON Schema object describing the tool arguments (root type "object"). */
  inputSchema?: Record<string, unknown>;
}

export interface PluginThemeContribution {
  id: string;
  title: string;
  colors: Palette;
  editable: boolean;
}

export type PluginActivityIcon = {
  id: string;
  title: string;
} & ({ path: string } | { image: string });

export interface PluginContributes {
  activityIcons: PluginActivityIcon[];
  themes: PluginThemeContribution[];
  views: PluginViewContribution[];
  pages: PluginPageContribution[];
  commands: PluginCommandContribution[];
  settings: PluginSettingDefinition[];
  mcpTools: PluginMcpToolContribution[];
}

export interface PluginManifest {
  id: string;
  name: string;
  version: string;
  description?: string;
  apiVersion: number;
  main: string;
  capabilities: PluginCapability[];
  contributes: PluginContributes;
}

export type PluginStatus =
  | "disabled"
  | "needs-confirmation"
  | "invalid"
  | "starting"
  | "active"
  | "stopping"
  | "crashed";

export interface PluginInfo {
  id: string;
  name: string;
  version: string;
  description?: string;
  dir: string;
  status: PluginStatus;
  error?: string;
  manifest: PluginManifest | null;
  capabilities: PluginCapability[];
  /** Effective setting values, falling back to manifest defaults. */
  settings: Record<string, PluginSettingValue>;
  /** Recent runtime log lines captured from the plugin process. */
  logs: string[];
}

export interface PluginsSnapshot {
  pluginsDir: string;
  plugins: PluginInfo[];
}

/** Request sent by renderer when the user interacts with a plugin block. */
export interface PluginActionRequest {
  pluginId: string;
  actionId: string;
  values?: Record<string, unknown>;
  payload?: unknown;
}
