import { useCallback, useLayoutEffect, useState, type ReactNode } from "react";
import { paletteSchema, type Palette } from "shared/theme/palette";
import { paletteStyles, readTheme, ThemeContext } from "@/shared/model/theme";

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [palette, setActivePalette] = useState<Palette | null>(null);
  const [colors, setColors] = useState(readTheme);

  const setPalette = useCallback((next: Palette | null) => {
    setActivePalette(next === null ? null : paletteSchema.parse(next));
  }, []);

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
