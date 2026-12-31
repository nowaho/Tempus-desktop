import type { Palette, PaletteKey } from "shared/theme/palette";

export type ThemeDefinition = {
  id: string;
  title: string;
} & (
  | { editable: true; defaults: Readonly<Palette> }
  | { editable: false; defaults: Readonly<Palette> | null }
);

const starterPalette: Palette = {
  page: "#241E18",
  surface: "#2E261F",
  raised: "#4A3B2C",
  text: "#C7B193",
  muted: "#917959",
  border: "#6E5B4B",
  accent: "#E3A52B",
  noActivity: "#BD1EB2",
  warning: "#FACC15",
  success: "#4ADE80",
  error: "#F87171",
  info: "#60A5FA",
};

// Each ID owns its overrides. Null uses the built-in stylesheet.
export const defaultTheme = {
  id: "default",
  title: "Tempus dark",
  editable: false,
  defaults: null,
} as const;

export const themes: readonly ThemeDefinition[] = [
  defaultTheme,
  { id: "custom", title: "My theme", editable: true, defaults: starterPalette },
];

export function changedColors(palette: Palette, defaults: Readonly<Palette>) {
  const changes: Partial<Palette> = {};
  for (const key of Object.keys(defaults) as PaletteKey[]) {
    if (palette[key].toLowerCase() !== defaults[key].toLowerCase()) {
      changes[key] = palette[key];
    }
  }
  return changes;
}
