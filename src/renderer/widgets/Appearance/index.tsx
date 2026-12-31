import { useAppearance } from "./model";
import { ThemeEditor, ThemeSelector } from "./ui";

export function Appearance() {
  const { theme, selectTheme, editor } = useAppearance();
  return (
    <>
      <ThemeSelector themeId={theme.id} onSelect={selectTheme} />
      <ThemeEditor key={theme.id} {...editor} />
    </>
  );
}
