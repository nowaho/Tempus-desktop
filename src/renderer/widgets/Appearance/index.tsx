import { useAppearance } from "./model";
import { ThemeEditor, ThemeFiles, ThemeSelector } from "./ui";

export function Appearance() {
  const { theme, selector, files, editor } = useAppearance();
  return (
    <>
      <ThemeSelector {...selector} />
      {!selector.themeId && (
        <p role="status" className="text-sm text-muted-foreground">
          The selected theme is unavailable. Tempus dark is active until the theme returns or you choose another.
        </p>
      )}
      <ThemeFiles key={`files-${theme.id}`} {...files} />
      <ThemeEditor key={theme.id} {...editor} />
    </>
  );
}
