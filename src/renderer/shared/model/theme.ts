import { useState } from "react";
import type { ThemeToken } from "./themeTokens";

// Canvas and color inputs need resolved CSS values from the current window.
export function readTheme() {
  const styles = getComputedStyle(document.documentElement);
  const css = (name: ThemeToken) => styles.getPropertyValue(name).trim();
  return {
    chart: {
      noActivity: css("--no-activity"),
      bar: css("--chart-bar"),
      line: css("--chart-line"),
      grid: css("--chart-grid"),
      tick: css("--chart-tick"),
      tooltipBg: css("--chart-tooltip-bg"),
      tooltipTitle: css("--chart-tooltip-title"),
      tooltipBody: css("--chart-tooltip-body"),
    },
    colorDefaults: {
      backgroundColor: css("--surface"),
      fontColor: css("--foreground"),
    },
  };
}

export type ChartTheme = ReturnType<typeof readTheme>["chart"];

export function useTheme() {
  const [theme] = useState(readTheme);
  return theme;
}
