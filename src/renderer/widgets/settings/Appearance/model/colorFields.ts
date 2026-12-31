import type { PaletteKey } from "shared/theme/palette";

export const colorFields = {
  page: "Page",
  surface: "Panels",
  raised: "Raised controls",
  border: "Borders",
  text: "Primary text",
  muted: "Secondary text",
  accent: "Buttons and charts",
  noActivity: "Unassigned sessions",
  success: "Success",
  warning: "Warnings",
  error: "Errors",
  info: "Information",
} satisfies Record<PaletteKey, string>;

export const colorGroups = [
  { title: "Surfaces", keys: ["page", "surface", "raised", "border"] },
  { title: "Text and accents", keys: ["text", "muted", "accent", "noActivity"] },
  { title: "Status and notifications", keys: ["success", "warning", "error", "info"] },
] as const;
