import { usePreferences } from "@/shared/model/preferences";
import { useTheme } from "@/shared/model/theme";
import { starterPalette } from "./starterPalette";

export function useAppearance() {
  const { themeId, custom } = usePreferences("appearance");
  const { setPalette } = useTheme();

  function selectTheme(id: string) {
    if (id === "default") setPalette(null);
    if (id === "custom") setPalette(custom ?? starterPalette);
  }

  return { themeId, selectTheme };
}
