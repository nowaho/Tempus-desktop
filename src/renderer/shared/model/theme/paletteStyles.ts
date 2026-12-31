import type { Palette, PaletteKey } from "shared/theme/palette";
import { themeTokens } from "./themeTokens";

// Only validated colors enter the stylesheet. Draft styles stay inside the preview.
export function paletteStyles(palette: Palette, scope: ":root" | ".theme-preview" = ":root") {
  const declarations: string[] = [];
  for (const key of Object.keys(themeTokens) as PaletteKey[]) {
    for (const token of themeTokens[key]) {
      declarations.push(`${token}: ${palette[key]};`);
    }
  }

  return `${scope} {
    ${declarations.join("\n    ")}
    --primary-foreground: contrast-color(var(--primary));
    --switch-thumb-on: var(--primary-foreground);
    --destructive-foreground: contrast-color(var(--destructive));
    --danger-foreground: contrast-color(var(--danger));
    --no-activity-foreground: contrast-color(var(--no-activity));
  }`;
}
