import { createContext, useContext } from "react";
import type { Palette } from "shared/theme/palette";
import type { readTheme } from "./theme";

type ThemeContextValue = ReturnType<typeof readTheme> & {
  palette: Readonly<Palette> | null;
  /** Pass null to restore the built-in stylesheet. */
  setPalette: (palette: Palette | null) => void;
};

export const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useTheme() {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error("useTheme requires a ThemeProvider");
  return theme;
}
