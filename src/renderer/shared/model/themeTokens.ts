import type { PaletteKey } from "shared/theme/palette";

type CssVariable = `--${string}`;
type TokenGroup = readonly [CssVariable, ...CssVariable[]];

// Only the renderer decides which CSS properties a palette can override.
// The UI uses --accent for hover surfaces and --primary for the palette accent.
export const themeTokens = {
  page: ["--page-background", "--titlebar", "--field-background"],
  surface: ["--surface", "--background", "--card", "--popover", "--switch-off"],
  raised: [
    "--surface-elevated",
    "--secondary",
    "--muted",
    "--accent",
    "--titlebar-hover",
    "--progress-track",
    "--chart-tooltip-bg",
  ],
  text: [
    "--foreground",
    "--emphasis",
    "--card-foreground",
    "--popover-foreground",
    "--secondary-foreground",
    "--accent-foreground",
    "--chart-tooltip-title",
    "--switch-thumb-off",
  ],
  muted: [
    "--foreground-secondary",
    "--muted-foreground",
    "--chart-tooltip-body",
    "--chart-tick",
    "--scrollbar-thumb-hover",
  ],
  border: [
    "--border",
    "--border-subtle",
    "--input",
    "--progress-inner",
    "--chart-grid",
    "--scrollbar-thumb",
    "--switch-border",
  ],
  accent: [
    "--primary",
    "--ring",
    "--switch-on",
    "--chart-bar",
    "--chart-line",
    "--progress-default",
    "--chapter-anchor",
  ],
  noActivity: ["--no-activity"],
  warning: ["--warning"],
  success: ["--success"],
  error: [
    "--danger",
    "--danger-soft",
    "--danger-strong",
    "--destructive",
    "--titlebar-close-hover",
  ],
  info: ["--info", "--best"],
} as const satisfies Record<PaletteKey, TokenGroup>;

export type ThemeToken = (typeof themeTokens)[PaletteKey][number];

/*
 * To connect a new palette field such as highlight to the UI:
 * 1. In src/renderer/app/styles/index.css, define the default under :root,
 *    e.g. --highlight: var(--palette-purple-500);
 * 2. Add `highlight: ["--highlight"]` to themeTokens. If the variable should
 *    follow an existing color, append it to that color's group instead.
 * 3. For Tailwind, add --color-highlight: var(--highlight); to @theme inline
 *    and use classes such as text-highlight or bg-highlight.
 * 4. If JavaScript needs the resolved value, expose css("--highlight")
 *    through readTheme() in theme.ts.
 */
