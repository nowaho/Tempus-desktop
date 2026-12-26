/**
 * Declarative UI block. Tempus validates the exact block props in main and
 * renders them with its own components; plugins never ship renderer code.
 */
export interface UiBlock {
  type: string;
  [key: string]: unknown;
}

export interface UiStatProps {
  label: string;
  value: string | number;
  hint?: string;
  icon?: string;
}

export interface UiTextProps {
  text: string;
  variant?: "body" | "muted" | "heading";
}

export interface UiListItem {
  id?: string;
  label: string;
  description?: string;
  value?: string | number;
}

export interface UiListProps {
  items: UiListItem[];
  emptyText?: string;
}

export interface UiTableColumn {
  key: string;
  label: string;
}

export interface UiTableProps {
  columns: UiTableColumn[];
  rows: Record<string, unknown>[];
  emptyText?: string;
}

export interface UiProgressProps {
  label: string;
  /** Current progress. Compared against `max` (default 1). */
  value: number;
  max?: number;
  hint?: string;
}

export interface UiChartPoint {
  label: string;
  value: number;
}

export interface UiChartProps {
  data: UiChartPoint[];
  kind?: "line" | "bar";
  label?: string;
}

export interface UiFormField {
  name: string;
  label: string;
  type: "text" | "number" | "boolean" | "select";
  options?: { label: string; value: string }[];
  placeholder?: string;
  required?: boolean;
}

export interface UiFormProps {
  action: string;
  fields: UiFormField[];
  submitLabel?: string;
}

export interface UiButtonProps {
  label: string;
  action: string;
  variant?: "default" | "outline" | "ghost" | "destructive";
  disabled?: boolean;
  payload?: unknown;
}

export interface UiStackProps {
  direction?: "row" | "column";
  gap?: "sm" | "md" | "lg";
  children: UiBlock[];
}

function block(type: string, props: object): UiBlock {
  return { type, ...props };
}

/** Builders for UI blocks rendered by Tempus. */
export const ui = {
  stat: (props: UiStatProps): UiBlock => block("stat", props),
  text: (props: UiTextProps): UiBlock => block("text", props),
  list: (props: UiListProps): UiBlock => block("list", props),
  table: (props: UiTableProps): UiBlock => block("table", props),
  progress: (props: UiProgressProps): UiBlock => block("progress", props),
  chart: (props: UiChartProps): UiBlock => block("chart", props),
  form: (props: UiFormProps): UiBlock => block("form", props),
  button: (props: UiButtonProps): UiBlock => block("button", props),
  stack: (props: UiStackProps): UiBlock => block("stack", props),
} as const;
