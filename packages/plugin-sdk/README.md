# @tempus/plugin-sdk

TypeScript types and helpers for Tempus plugins (API v1).

The package is a local npm workspace of the Tempus repository and is bundled
into a plugin's `index.js` at build time; plugins do not ship `node_modules`.

## Build

From `apps/desktop`:

```bash
npm install
npm run build:sdk
```

This compiles `src/index.ts` into `dist/index.js` and `dist/index.d.ts`.

## Use in a plugin

```ts
import { definePlugin, ui } from "@tempus/plugin-sdk";

export default definePlugin({
  activate(ctx) {
    // ...
  },
});
```

The plugin build must bundle `@tempus/plugin-sdk` and output CommonJS:

```bash
npx esbuild src/index.ts --bundle --platform=node --target=node20 --format=cjs --outfile=index.js
```

For external plugin projects, install a packed tarball as a dev dependency:

```bash
# in apps/desktop
npm pack ./packages/plugin-sdk

# in the plugin project
npm install --save-dev /path/to/tempus-plugin-sdk-0.1.0.tgz esbuild
```

See `apps/desktop/docs/plugins.md` for the complete authoring guide.

## Activity icons

Copy either example folder from `examples/plugins` into the plugins directory
shown in Tempus settings, reload plugins and enable the pack. No build is needed.
`outdoor-icons` uses filled SVG paths. `pixel-icons` includes a PNG and an animated GIF.

Add an `activityIcons` array under `contributes` in the plugin manifest:

```json
{
  "contributes": {
    "activityIcons": [
      { "id": "summit", "title": "Summit", "path": "M2 21L12 3L22 21Z" },
      { "id": "star", "title": "Twinkling Star", "file": "star.gif" }
    ]
  }
}
```

Each entry needs a unique ID and title. Supply exactly one of the following:

- `path` contains SVG path data in a 24 by 24 viewBox filled with the current text color.
- `file` names a PNG, JPEG, WebP or GIF beside manifest.json. Use letters, digits,
  underscores and hyphens in the filename stem. Subdirectories and URLs are rejected.

Each pack can declare up to 32 icons and 512 KiB of raster files in total.
No capabilities are required. The activity stores `plugin:<plugin-id>:<icon-id>`,
so keep both IDs stable. Disabling the plugin removes its choices and leaves
a fallback on existing activities until the plugin is enabled again.
