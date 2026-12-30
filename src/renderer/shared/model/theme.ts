import { createContext, useContext } from "react";
import {
  accentText,
  type Palette,
  type ThemeOption,
} from "shared/plugins/themes";

// Only the app chooses CSS property names. Plugins supply opaque colors.
export function themeProperties(p: Palette): Record<string, string> {
  const values: Record<string, string> = {};
  const assign = (color: string, names: string) => {
    for (const name of names.split(" ")) values["--" + name] = color;
  };
  assign(p.page, "page-background titlebar field-background");
  assign(p.surface, "surface background card popover switch-off");
  assign(
    p.raised,
    "surface-elevated secondary muted accent titlebar-hover progress-track chart-tooltip-bg",
  );
  assign(
    p.text,
    "foreground card-foreground popover-foreground secondary-foreground accent-foreground chart-tooltip-title switch-thumb-off",
  );
  assign(
    p.muted,
    "foreground-secondary muted-foreground chart-tooltip-body chart-tick scrollbar-thumb-hover",
  );
  assign(
    p.border,
    "border border-subtle input progress-inner chart-grid scrollbar-thumb switch-border",
  );
  assign(
    p.accent,
    "primary ring switch-on chart-bar chart-line progress-default",
  );
  assign(accentText(p.accent), "primary-foreground switch-thumb-on");
  return values;
}

export function applyPalette(style: CSSStyleDeclaration, palette?: Palette) {
  const properties = palette ? themeProperties(palette) : {};
  for (const [name, value] of Object.entries(properties))
    style.setProperty(name, value);
  return () => {
    for (const name of Object.keys(properties)) style.removeProperty(name);
  };
}

export function readTheme() {
  const styles = getComputedStyle(document.documentElement);
  const css = (name: string) => styles.getPropertyValue("--" + name).trim();
  return {
    chart: {
      bar: css("chart-bar"),
      line: css("chart-line"),
      grid: css("chart-grid"),
      tick: css("chart-tick"),
      tooltipBg: css("chart-tooltip-bg"),
      tooltipTitle: css("chart-tooltip-title"),
      tooltipBody: css("chart-tooltip-body"),
    },
    colorDefaults: {
      backgroundColor: css("surface") || "#0b0b0b",
      fontColor: css("foreground") || "#fafafa",
    },
  };
}

export type ChartTheme = ReturnType<typeof readTheme>["chart"];
export const ThemeContext = createContext<ReturnType<typeof readTheme> | null>(
  null,
);
export const ThemeOptionsContext = createContext<ThemeOption[]>([]);

export function useTheme() {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error("Missing ThemeProvider");
  return theme;
}

export function themeKey(theme: ThemeOption) {
  return theme.pluginId + ":" + theme.id;
}

export function resolvePalette(
  id: string,
  custom: Palette,
  options: ThemeOption[],
) {
  if (id === "custom") return custom;
  return options.find((theme) => themeKey(theme) === id)?.colors;
}
