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
});

export type Palette = z.infer<typeof paletteSchema>;

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const s = parseInt(hex.slice(i, i + 2), 16) / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function accentText(hex: string) {
  return luminance(hex) > 0.179 ? "#000000" : "#ffffff";
}

// The rest of the app still assumes dark controls and light icons.
export function isReadable(palette: Palette) {
  const brightest = Math.max(
    ...[palette.page, palette.surface, palette.raised].map(luminance),
  );
  return [palette.text, palette.muted].every(
    (color) => (luminance(color) + 0.05) / (brightest + 0.05) >= 4.5,
  );
}

export const themeColorsSchema = paletteSchema.check(
  z.refine(
    isReadable,
    "Use light text with at least 4.5:1 contrast on all three dark backgrounds",
  ),
);

export interface ThemeContribution {
  id: string;
  title: string;
  colors: Palette;
}

export interface ThemeOption extends ThemeContribution {
  pluginId: string;
}

export const customDefaults: Palette = {
  page: "#0b111c",
  surface: "#111c2c",
  raised: "#1d2b40",
  text: "#f1f5ff",
  muted: "#a6bad2",
  border: "#40536d",
  accent: "#76e5cb",
};
