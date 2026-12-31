import { ServiceText } from "@/shared/ui";
import { useAppearance } from "./model";
import { ThemeEditor, ThemeFiles, ThemeSelector } from "./ui";

export function Appearance() {
  const { theme, selector, files, editor } = useAppearance();
  return (
    <>
      <ThemeSelector {...selector} />
      {!selector.themeId && (
        <ServiceText variant="warning" role="status">
          The selected theme is unavailable. Tempus dark is active until the
          theme returns or you choose another.
        </ServiceText>
      )}
      <ThemeFiles key={`files-${theme.id}`} {...files} />
      <ThemeEditor key={theme.id} {...editor} />
    </>
  );
}
