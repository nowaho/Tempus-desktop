import { useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { paletteSchema, type Palette } from "shared/theme/palette";
import { setPreference, usePreferences } from "@/shared/model/preferences";
import {
  changedColors,
  defaultTheme,
  paletteStyles,
  readTheme,
  ThemeContext,
  themes as builtInThemes,
  type ThemeDefinition,
} from "@/shared/model/theme";
import { usePluginThemes } from "@/widgets/PluginViews/model/usePluginContributions";

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { themeId, overrides } = usePreferences("appearance");
  const pluginThemes = usePluginThemes();
  const themes = useMemo<readonly ThemeDefinition[]>(() => [
    ...builtInThemes,
    ...pluginThemes.map(({ pluginId, id, title, colors, editable }) => ({
      id: `${pluginId}:${id}`,
      title: `${title} · ${pluginId}`,
      defaults: colors,
      editable,
    })),
  ], [pluginThemes]);
  // Keep the saved ID while its plugin is disabled or restarting.
  const theme = themes.find((item) => item.id === themeId) ?? defaultTheme;
  const changes = overrides[theme.id];
  const palette = useMemo(
    () => theme.editable ? { ...theme.defaults, ...changes } : theme.defaults,
    [theme, changes],
  );
  const [colors, setColors] = useState(readTheme);

  function setPalette(next: Palette | null) {
    if (next === null) {
      setPreference("appearance", "themeId", defaultTheme.id);
      return;
    }
    if (!theme.editable) return;

    const diff = changedColors(paletteSchema.parse(next), theme.defaults);
    const updated = { ...overrides };
    if (Object.keys(diff).length) updated[theme.id] = diff;
    else delete updated[theme.id];
    setPreference("appearance", "overrides", updated);
  }

  // React inserts or removes the overrides before layout effects run.
  // Read the resulting CSS values for charts and color inputs before paint.
  useLayoutEffect(() => {
    setColors(readTheme());
  }, [palette]);

  return (
    <ThemeContext.Provider value={{ ...colors, themes, theme, themeId, palette, setPalette }}>
      {palette && <style>{paletteStyles(palette)}</style>}
      {children}
    </ThemeContext.Provider>
  );
}
