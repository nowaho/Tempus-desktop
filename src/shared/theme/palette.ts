import { z } from "zod/mini";

const hex = z.string().check(z.regex(/^#[0-9a-f]{6}$/i));

export const paletteSchema = z.strictObject({
  page: hex,
  surface: hex,
  raised: hex,
  text: hex,
  muted: hex,
  border: hex,
  accent: hex,
  noActivity: hex,
  warning: hex,
  success: hex,
  error: hex,
  info: hex,
});

export type Palette = z.infer<typeof paletteSchema>;
export type PaletteKey = keyof Palette;

/*
 * To add an independently editable color, add a field such as `highlight: hex`
 * to paletteSchema. Palette and PaletteKey update automatically.
 * Every palette must supply the new field as #RRGGBB.
 * Map the key in src/renderer/shared/model/theme/themeTokens.ts.
 */
