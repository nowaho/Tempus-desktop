import type { Palette, PaletteKey } from "shared/theme/palette";
import { themeTokens } from "./themeTokens";

// Property names come from the token map. The provider validates every hex value.
export function paletteStyles(palette: Palette) {
  const declarations: string[] = [];
  for (const key of Object.keys(themeTokens) as PaletteKey[]) {
    for (const token of themeTokens[key]) {
      declarations.push(`${token}: ${palette[key]};`);
    }
  }

  return `:root {
    ${declarations.join("\n    ")}
    --primary-foreground: contrast-color(var(--primary));
    --switch-thumb-on: var(--primary-foreground);
    --destructive-foreground: contrast-color(var(--destructive));
    --danger-foreground: contrast-color(var(--danger));
    --no-activity-foreground: contrast-color(var(--no-activity));
  }`;
}
