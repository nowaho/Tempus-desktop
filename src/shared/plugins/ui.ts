import type { PluginActivityIcon, PluginThemeContribution } from "./types";

export type PluginUiTextVariant = "body" | "muted" | "heading";

export interface PluginUiStatBlock {
  type: "stat";
  label: string;
  value: string | number;
  hint?: string;
  icon?: string;
}

export interface PluginUiTextBlock {
  type: "text";
  text: string;
  variant?: PluginUiTextVariant;
}

export interface PluginUiListItem {
  id?: string;
  label: string;
  description?: string;
  value?: string | number;
}

export interface PluginUiListBlock {
  type: "list";
  items: PluginUiListItem[];
  emptyText?: string;
}

export interface PluginUiTableColumn {
  key: string;
  label: string;
}

export interface PluginUiTableBlock {
  type: "table";
  columns: PluginUiTableColumn[];
  rows: Record<string, unknown>[];
  emptyText?: string;
}

export interface PluginUiProgressBlock {
  type: "progress";
  label: string;
  value: number;
  max?: number;
  hint?: string;
}

export interface PluginUiChartPoint {
  label: string;
  value: number;
}

export interface PluginUiChartBlock {
  type: "chart";
  data: PluginUiChartPoint[];
  kind?: "line" | "bar";
  label?: string;
}

export interface PluginUiFormOption {
  label: string;
  value: string;
}

export interface PluginUiFormField {
  name: string;
  label: string;
  type: "text" | "number" | "boolean" | "select";
  options?: PluginUiFormOption[];
  placeholder?: string;
  required?: boolean;
}

export interface PluginUiFormBlock {
  type: "form";
  action: string;
  fields: PluginUiFormField[];
  submitLabel?: string;
}

export interface PluginUiButtonBlock {
  type: "button";
  label: string;
  action: string;
  variant?: "default" | "outline" | "ghost" | "destructive";
  disabled?: boolean;
  payload?: unknown;
}

export interface PluginUiStackBlock {
  type: "stack";
  direction?: "row" | "column";
  gap?: "sm" | "md" | "lg";
  children: PluginUiBlock[];
}

export type PluginUiBlock =
  | PluginUiStatBlock
  | PluginUiTextBlock
  | PluginUiListBlock
  | PluginUiTableBlock
  | PluginUiProgressBlock
  | PluginUiChartBlock
  | PluginUiFormBlock
  | PluginUiButtonBlock
  | PluginUiStackBlock;

/** Latest declarative render snapshot for one declared plugin view. */
export interface PluginViewSnapshot {
  pluginId: string;
  viewId: string;
  slot: string;
  title?: string;
  block: PluginUiBlock;
}

/** Declared plugin page and its latest content block, if the plugin sent one. */
export interface PluginPageSnapshot {
  pluginId: string;
  pageId: string;
  title: string;
  icon?: string;
  sidebar: boolean;
  block: PluginUiBlock | null;
}

/** Command exposed by an active plugin in the command palette. */
export interface PluginCommandSnapshot {
  pluginId: string;
  commandId: string;
  title: string;
}

export interface PluginThemeSnapshot extends PluginThemeContribution {
  pluginId: string;
}

/** Contributions currently registered in main. */
export interface PluginContributions {
  revision: number;
  activityIcons: Array<PluginActivityIcon & { pluginId: string }>;
  themes: PluginThemeSnapshot[];
  views: PluginViewSnapshot[];
  pages: PluginPageSnapshot[];
  commands: PluginCommandSnapshot[];
}
