# Log Test plugin

Example plugin for the Tempus plugin system (v1). It logs session events and
also demonstrates every UI contribution of the plugin API: views, pages,
commands, settings, and actions.

## Files

- `manifest.json` — plugin metadata, `sessions:read` capability, one `today`
  view in the `overview.widget` slot, one `report` page with a sidebar item,
  one `refresh` command, one `prefix` setting, and one `status` MCP tool.
- `src/index.ts` — plugin source using `@tempus/plugin-sdk`.
- `index.js` — built CommonJS bundle that Tempus loads (manifest + built
  `index.js` is the whole install).
- `build.mjs` — rebuilds `index.js` with esbuild.

## Build

The example uses the `@tempus/plugin-sdk` workspace package. From
`apps/desktop`:

```bash
npm install
npm run build:sdk
node examples/plugins/log-test/build.mjs
```

(`npm run build:examples` builds the SDK and both example plugins.) See
[`docs/plugins.md`](../../../docs/plugins.md) for the full plugin authoring
guide and how to consume the SDK from an external plugin project.

## Try it

1. Copy this folder (`manifest.json` + `index.js`) into the Tempus plugins
   folder shown in Settings -> Plugins.
2. Press **Reload**, then **Enable** and confirm permissions.
3. Open Overview. The plugin renders its `today` view in the
   `overview.widget` slot with today's focus progress and a **Refresh**
   button.
4. Open the **Log Test** item in the sidebar. It leads to the plugin's
   `report` page with a stat, the five most recent sessions, and a
   **Refresh page** button.
5. Open the command palette and run **Log Test: refresh widget** (or invoke
   the command with arguments from the palette) to refresh both the widget
   and the page.
6. Go to Settings -> Plugins and edit **Log prefix**. The setting is
   persisted, sent to the running plugin, and the Overview widget label
   updates in every window.
7. Complete a session in Tempus. The plugin logs
   `[plugin:log-test] [log] [<prefix>] session.completed: ...` in the main
   process console and updates its view and page in every subscribed window.
8. Connect an MCP client to Tempus (Settings -> MCP -> **Connect to OpenCode**,
   or run `dist-electron/mcp/index.js` yourself). While the plugin is active,
   `tools/list` includes `log-test__status` alongside the built-in
   `list_sessions` and `add_session` tools. Calling
   `log-test__status` with `{ "limit": 3 }` returns today's focus time and the
   three most recent sessions as JSON text. Disable the plugin and the tool
   disappears from `tools/list`; clients that support list-changed
   notifications are notified immediately.

`index.js` must be a single CommonJS bundle: the plugin folder lives outside
Tempus's package, so a bare `.js` file is loaded as CommonJS. The example's
`build.mjs` uses esbuild with `format: "cjs"`.

## How the UI pieces map to the manifest

- `views`: `today` renders in `overview.widget`; `ctx.views.update("today", ...)`
  replaces its snapshot.
- `pages`: `report` becomes a route at `/plugins/log-test/report` and a sidebar
  link; `ctx.views.update("report", ...)` sets its content block.
- `commands`: `refresh` is handled with `ctx.commands.handle("refresh", ...)`
  and appears in the command palette while the plugin is active.
- `mcpTools`: `status` is declared with a JSON Schema and handled with
  `ctx.mcp.handle("status", ...)`. It is exposed to MCP clients as
  `log-test__status`; only active plugins with a registered handler expose
  their tools.
- `settings`: `prefix` is edited in Settings -> Plugins; changes arrive through
  `ctx.settings.onChange(...)`.
- `actions`: buttons and forms dispatch `ctx.actions.on(...)` handlers through
  Tempus, never by running plugin code in the window.
- `session.completed` (requires `sessions:read`) triggers a refresh.

If the plugin process crashes, Tempus keeps running: the plugin row shows
**Crashed** with the error and a **Restart** button, and its widget, page,
sidebar item, commands, and MCP tools disappear.
