import { createContext, useContext } from "react";
import type { Palette } from "shared/theme/palette";
import type { readTheme } from "./theme";

type ThemeContextValue = ReturnType<typeof readTheme> & {
  palette: Readonly<Palette> | null;
  /** Save and apply in all windows. Null selects the built-in theme and keeps the saved palette. */
  setPalette: (palette: Palette | null) => void;
};

export const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useTheme() {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error("useTheme requires a ThemeProvider");
  return theme;
}
