import { useState } from "react";
import { paletteSchema, type Palette, type PaletteKey } from "shared/theme/palette";
import { setPreference } from "@/shared/model/preferences";
import { changedColors, useTheme } from "@/shared/model/theme";
import type { ThemeColors } from "./themeFile";

type Draft = { draft: Palette; preview: Palette };

export function useAppearance() {
  const { theme, themeId, themes, palette, resolvedPalette, setPalette } = useTheme();
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const saved = palette ?? resolvedPalette;
  const edits = theme.editable ? drafts[theme.id] : undefined;
  const draft = edits?.draft ?? saved;
  const preview = edits?.preview ?? saved;
  const valid = paletteSchema.safeParse(draft).success;
  const changes = theme.editable ? changedColors(draft, theme.defaults) : {};
  const canReset = theme.editable && (
    Object.keys(changes).length > 0 || Object.keys(changedColors(saved, theme.defaults)).length > 0
  );

  function selectTheme(id: string) {
    setPreference("appearance", "themeId", id);
  }

  function importColors(colors: ThemeColors) {
    if (!theme.editable) return;
    if (colors === "default") {
      setPalette(null);
      return;
    }
    setDrafts((current) => ({
      ...current,
      [theme.id]: { draft: colors, preview: colors },
    }));
  }

  function changeColor(key: PaletteKey, value: string) {
    if (!theme.editable) return;
    const validColor = paletteSchema.shape[key].safeParse(value).success;
    setDrafts((current) => {
      const previous = current[theme.id];
      const lastPreview = previous?.preview ?? saved;
      return {
        ...current,
        [theme.id]: {
          draft: { ...(previous?.draft ?? saved), [key]: value },
          preview: validColor ? { ...lastPreview, [key]: value } : lastPreview,
        },
      };
    });
  }

  function apply(colors: Palette) {
    if (!theme.editable) return;
    setPalette(colors);
    setDrafts((current) => {
      const remaining = { ...current };
      delete remaining[theme.id];
      return remaining;
    });
  }

  return {
    theme,
    selector: {
      themes,
      themeId: themeId === theme.id ? themeId : "",
      onSelect: selectTheme,
    },
    files: {
      colors: palette === null ? "default" as const : valid ? draft : null,
      onImport: theme.editable ? importColors : undefined,
    },
    editor: {
      draft,
      preview,
      theme,
      changes,
      canReset,
      canSave: theme.editable && valid && Object.keys(changedColors(draft, saved)).length > 0,
      valid,
      changeColor,
      save: () => {
        if (valid) apply(draft);
      },
      reset: () => {
        if (theme.editable) apply(theme.defaults);
      },
    },
  };
}

export type ThemeEditorProps = ReturnType<typeof useAppearance>["editor"];
export type ThemeFilesProps = ReturnType<typeof useAppearance>["files"];
