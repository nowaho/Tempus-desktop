import { useLayoutEffect, useState, type ReactNode } from "react";
import { paletteSchema, type Palette } from "shared/theme/palette";
import { setPreference, setPreferences, usePreferences } from "@/shared/model/preferences";
import { paletteStyles, readTheme, ThemeContext } from "@/shared/model/theme";

function setPalette(next: Palette | null) {
  if (next === null) {
    // Keep the personal palette available when switching to the built-in theme.
    setPreference("appearance", "themeId", "default");
    return;
  }
  setPreferences("appearance", { themeId: "custom", custom: paletteSchema.parse(next) });
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { themeId, custom } = usePreferences("appearance");
  const palette = themeId === "custom" ? custom : null;
  const [colors, setColors] = useState(readTheme);

  // React inserts or removes the overrides before layout effects run.
  // Read the resulting CSS values for charts and color inputs before paint.
  useLayoutEffect(() => {
    setColors(readTheme());
  }, [palette]);

  return (
    <ThemeContext.Provider value={{ ...colors, palette, setPalette }}>
      {palette && <style>{paletteStyles(palette)}</style>}
      {children}
    </ThemeContext.Provider>
  );
}
