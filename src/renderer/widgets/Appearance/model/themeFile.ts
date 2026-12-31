import { z } from "zod/mini";
import { paletteSchema } from "shared/theme/palette";

const themeFileSchema = z.strictObject({
  version: z.literal(1),
  colors: z.union([paletteSchema, z.literal("default")]),
});

export type ThemeColors = z.infer<typeof themeFileSchema>["colors"];

export async function readThemeFile(file: File): Promise<ThemeColors> {
  if (file.size > 64 * 1024) throw new Error("Choose a theme file up to 64 KiB.");
  const text = await file.text();
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("The selected file is not valid JSON.");
  }
  const result = themeFileSchema.safeParse(data);
  if (!result.success) {
    throw new Error('Expected a version 1 theme with all 12 colors in #RRGGBB format or "default".');
  }
  return result.data.colors;
}

export function downloadTheme(colors: ThemeColors) {
  const json = JSON.stringify({ version: 1, colors }, null, 2);
  const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "tempus-theme.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
