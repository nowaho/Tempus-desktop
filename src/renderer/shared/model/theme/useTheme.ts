import { createContext, useContext } from "react";
import type { Palette } from "shared/theme/palette";
import type { readTheme } from "./theme";
import type { ThemeDefinition } from "./themes";

type ThemeContextValue = ReturnType<typeof readTheme> & {
  theme: ThemeDefinition;
  /** Saved selection, which may be temporarily unavailable. */
  themeId: string;
  themes: readonly ThemeDefinition[];
  palette: Readonly<Palette> | null;
  /** Save changes to the selected editable theme. Null switches to Tempus dark. */
  setPalette: (palette: Palette | null) => void;
};

export const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useTheme() {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error("useTheme requires a ThemeProvider");
  return theme;
}
