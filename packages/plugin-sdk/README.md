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
