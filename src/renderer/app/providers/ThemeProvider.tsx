import { type ReactNode, useLayoutEffect, useState } from "react";
import { usePreferences } from "@/shared/model/preferences";
import {
  applyPalette,
  readTheme,
  resolvePalette,
  ThemeContext,
  ThemeOptionsContext,
} from "@/shared/model/theme";
import { usePluginContributions } from "@/widgets/PluginViews";

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { themeId, custom } = usePreferences("appearance");
  const { themes } = usePluginContributions();
  // Keep the saved choice through plugin startup, reloads and crashes.
  // Stable primitive dependencies avoid repainting charts on widget updates.
  const palette = resolvePalette(themeId, custom, themes);
  const [values, setValues] = useState(readTheme);
  const { page, surface, raised, text, muted, border, accent } = palette ?? {};

  useLayoutEffect(() => {
    const restore = applyPalette(document.documentElement.style, palette);
    setValues(readTheme());
    return restore;
  }, [page, surface, raised, text, muted, border, accent]);

  return (
    <ThemeOptionsContext.Provider value={themes}>
      <ThemeContext.Provider value={values}>{children}</ThemeContext.Provider>
    </ThemeOptionsContext.Provider>
  );
}
