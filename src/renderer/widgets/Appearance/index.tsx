import { useAppearance } from "./model";
import { ThemeEditor, ThemeFiles, ThemeSelector } from "./ui";

export function Appearance() {
  const { theme, selectTheme, files, editor } = useAppearance();
  return (
    <>
      <ThemeSelector themeId={theme.id} onSelect={selectTheme} />
      <ThemeFiles key={`files-${theme.id}`} {...files} />
      <ThemeEditor key={theme.id} {...editor} />
    </>
  );
}
