import { useAppearance } from "./model";
import { ThemeSelector } from "./ui";

export function Appearance() {
  const { themeId, selectTheme } = useAppearance();
  return <ThemeSelector themeId={themeId} onSelect={selectTheme} />;
}
