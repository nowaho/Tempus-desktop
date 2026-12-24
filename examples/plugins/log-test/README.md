# Log Test plugin

Minimal example plugin for the Tempus plugin system.

## Files

- `manifest.json` — plugin metadata, `sessions:read` capability, one view and one setting.
- `src/index.ts` — plugin source using `@tempus/plugin-sdk`.
- `index.js` — built CommonJS bundle that Tempus loads (manifest + built `index.js` is the whole install).
- `build.mjs` — rebuilds `index.js` with esbuild.

## Build

From `apps/desktop`:

```bash
node examples/plugins/log-test/build.mjs
```

## Try it

1. Copy this folder (`manifest.json` + `index.js`) into the Tempus plugins folder shown in Settings -> Plugins.
2. Press **Reload**, then **Enable** and confirm permissions.
3. Open Overview. The plugin renders its `today` view in the `overview.widget` slot with today's focus progress and a **Refresh** button.
4. Complete a session in Tempus. The plugin logs `[plugin:log-test] [log] [log-test] session.completed: ...` in the main process console and updates its view in every subscribed window. Recent plugin logs are also shown in the plugin row.

`index.js` must be a single CommonJS bundle: the plugin folder lives outside Tempus's package, so a bare `.js` file is loaded as CommonJS. The example's `build.mjs` uses esbuild with `format: "cjs"`.

The **Refresh** button sends a `plugins:action` request to the plugin process and demonstrates declarative `ui.button` blocks and `ctx.actions.on(...)` handlers.

If the plugin process crashes, Tempus keeps running: the plugin row shows **Crashed** with the error and a **Restart** button, and its widget disappears.
