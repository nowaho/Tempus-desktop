import fs from "node:fs";
import path from "node:path";
import type { PluginActivityIcon } from "shared/plugins/types";
import type { parsePluginManifest } from "./manifest";

type IconDeclarations = ReturnType<
  typeof parsePluginManifest
>["contributes"]["activityIcons"];

// Only manifest-validated basenames reach this function. Do not expose local
// paths to the renderer or re-read files every time a widget updates.
export function resolveActivityIcons(
  dir: string,
  icons: IconDeclarations,
): PluginActivityIcon[] {
  let remaining = 512 * 1024;
  return icons.map((icon) => {
    if ("path" in icon) return icon;
    const { id, title, file } = icon;
    const filename = path.join(dir, file);
    const stat = fs.lstatSync(filename);
    if (!stat.isFile() || !stat.size || stat.size > remaining) {
      throw new Error(
        `Invalid icon file "${file}". Use regular files totaling up to 512 KiB.`,
      );
    }
    const bytes = fs.readFileSync(filename);
    remaining -= bytes.length;
    const ext = path.extname(file).slice(1).toLowerCase();
    const mime = ext === "jpg" ? "jpeg" : ext;
    const image = `data:image/${mime};base64,${bytes.toString("base64")}`;
    return { id, title, image };
  });
}
