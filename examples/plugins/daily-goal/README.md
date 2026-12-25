# Daily Goal plugin

Second example plugin for Tempus (v1). It keeps the starter example short:
one Overview widget, one setting, one command, and one MCP tool.

## Files

- `manifest.json` - plugin metadata, `sessions:read` capability, a `today` view
  in the `overview.widget` slot, a `refresh` command, the `goalHours` setting,
  and the `status` MCP tool.
- `src/index.ts` - plugin source using `@tempus/plugin-sdk`.
- `index.js` - built CommonJS bundle loaded by Tempus.
- `build.mjs` - rebuilds `index.js` with esbuild.

## Build

From `apps/desktop`:

```bash
npm install
npm run build:sdk
node examples/plugins/daily-goal/build.mjs
```

(`npm run build:examples` builds the SDK and both example plugins.)

## Try it

1. Copy `manifest.json` and `index.js` into the plugins folder shown in
   **Settings -> Plugins**, then press **Reload**.
2. Press **Enable** and confirm the `sessions:read` permission.
3. Open Overview. The **Daily Goal** widget shows today's focus hours against
   the goal and a **Refresh** button.
4. Go to **Settings -> Plugins** and change **Goal hours per day**. The widget
   updates in every window immediately.
5. Complete a session in Tempus (or run **Daily Goal: refresh widget** from the
   command palette). The widget updates after `session.completed`.
6. Ask an MCP client to call `daily-goal__status`. It returns JSON like:

   ```json
   {
     "hoursToday": 1.5,
     "goalHours": 6,
     "remainingHours": 4.5,
     "progressPercent": 25,
     "reached": false
   }
   ```

7. Disable the plugin. The widget, command, and `daily-goal__status` MCP tool
   disappear immediately.
