# Building Tempus plugins (API v1)

A Tempus plugin is a folder containing `manifest.json` and a built CommonJS
entry file (`index.js` by default). The manifest declares everything the plugin
adds to Tempus. At runtime the plugin's backend code runs in a separate
Electron `utilityProcess`; Tempus main validates its requests and the windows
render its UI from declarative blocks. Plugins never ship renderer code.

> **Not a sandbox.** Plugin code runs with full Node.js access: files,
> network, environment variables, and child processes. Declared capabilities
> only gate Tempus data APIs and events. The confirmation dialog warns about
> this, and the plugin stays disabled until the user confirms.

- [Quick start](#quick-start)
- [Project layout and build](#project-layout-and-build)
- [Installing and enabling](#installing-and-enabling)
- [Manifest reference](#manifest-reference)
- [Context API](#context-api)
- [UI blocks](#ui-blocks)
- [Events and capabilities](#events-and-capabilities)
- [MCP tools](#mcp-tools)
- [Lifecycle, confirmation, and errors](#lifecycle-confirmation-and-errors)
- [Examples](#examples)
- [Troubleshooting](#troubleshooting)

## Quick start

Requirements: Node.js 20+ and the Tempus desktop dependencies installed.

The SDK is a local workspace package at `packages/plugin-sdk`:

```bash
cd apps/desktop
npm install
npm run build:sdk
```

`npm run build:sdk` compiles `packages/plugin-sdk/src/index.ts` to
`dist/index.js` and `dist/index.d.ts`. Inside this repository a plugin imports
it with a normal package import and the build bundles it.

Create an external plugin project anywhere. The tarball produced by
`npm pack` is enough; publishing to npm or creating another git repository is
optional:

```bash
# Run from apps/desktop, where the desktop dependencies are installed:
npm pack ./packages/plugin-sdk
# Produces ./tempus-plugin-sdk-0.1.0.tgz

mkdir my-plugin && cd my-plugin
npm init -y
npm install --save-dev /path/to/tempus-plugin-sdk-0.1.0.tgz esbuild
```

Create `manifest.json`:

```json
{
  "id": "hello-world",
  "name": "Hello World",
  "version": "1.0.0",
  "description": "Shows a greeting in the Overview widget.",
  "apiVersion": 1,
  "main": "index.js",
  "capabilities": [],
  "contributes": {
    "views": [
      { "id": "hello", "slot": "overview.widget", "title": "Hello World" }
    ],
    "commands": [{ "id": "refresh", "title": "Hello World: refresh" }],
    "settings": [
      {
        "key": "name",
        "type": "string",
        "label": "Name to greet",
        "default": "Tempus"
      }
    ]
  }
}
```

Create `src/index.ts`:

```ts
import { definePlugin, ui } from "@tempus/plugin-sdk";

export default definePlugin({
  async activate(ctx) {
    const render = async () => {
      const name = await ctx.settings.get<string>("name");
      await ctx.views.update(
        "hello",
        ui.text({ text: `Hello, ${name}!`, variant: "heading" }),
      );
    };

    ctx.settings.onChange(render);
    ctx.commands.handle("refresh", async () => {
      await render();
      return { ok: true };
    });
    await render();
  },
});
```

Build a single CommonJS bundle that includes the SDK:

```bash
npx esbuild src/index.ts --bundle --platform=node --target=node20 --format=cjs --outfile=index.js
```

Or add to `package.json`:

```json
{
  "private": true,
  "scripts": {
    "build": "esbuild src/index.ts --bundle --platform=node --target=node20 --format=cjs --outfile=index.js"
  }
}
```

Then follow [Installing and enabling](#installing-and-enabling).

## Project layout and build

A plugin project can look like this:

```
my-plugin/
  manifest.json       # committed, copied to the Tempus plugins folder
  src/index.ts        # source
  index.js            # built CommonJS bundle, copied with manifest.json
  package.json        # optional, only for building
```

The installed plugin is only:

```
<plugins folder>/<any folder name>/
  manifest.json
  index.js            # or the file named by manifest.main
```

Notes:

- The entry file must be a single CommonJS bundle. Tempus loads it from a
  folder outside its own package, so bare runtime `import`s and
  `node_modules` are not available inside the plugins folder. esbuild
  bundles `@tempus/plugin-sdk` into `index.js` for you.
- `manifest.main` must match `/^[A-Za-z0-9._-]+\.js$/` and the file must exist
  in the plugin folder.
- Do not copy `node_modules`, `src`, or build tooling into the plugins folder.
- Provided examples build with `npm run build:examples` from `apps/desktop`
  (which runs `build:sdk` first). Inside the repo the workspace symlink
  `node_modules/@tempus/plugin-sdk` resolves the package.

## Installing and enabling

1. Open **Settings -> Plugins** and note the **Plugins folder** path.
2. Copy the plugin folder (or at least `manifest.json` + built entry file)
   into it.
3. Press **Reload**. Invalid manifests appear with status **Invalid** and the
   validation error; valid ones appear as **Disabled**.
4. Press **Enable** and confirm the dialog. It lists the plugin's declared
   Tempus capabilities and reminds you that plugins are not sandboxed.
5. The status changes from **Starting** to **Active**. Its widget/page/
   sidebar/command/MCP contributions appear; logs show in the plugin row.

To update a plugin, replace its files and press **Reload**. If the entry code
or capabilities changed, Tempus disables it until you confirm again.

## Manifest reference

`manifest.json` is validated with a Zod schema. Unknown manifest keys are
stripped; invalid field values or duplicates make the plugin invalid.

```json
{
  "id": "daily-goal",
  "name": "Daily Goal",
  "version": "1.0.0",
  "description": "Tracks a daily focus goal.",
  "apiVersion": 1,
  "main": "index.js",
  "capabilities": ["sessions:read"],
  "contributes": {
    "views": [
      { "id": "today", "slot": "overview.widget", "title": "Daily Goal" }
    ],
    "pages": [
      { "id": "report", "title": "Daily Goal", "icon": "Target", "sidebar": true }
    ],
    "commands": [{ "id": "refresh", "title": "Daily Goal: refresh" }],
    "settings": [
      {
        "key": "goalHours",
        "type": "number",
        "label": "Goal hours per day",
        "description": "Target focus time.",
        "default": 6
      }
    ],
    "mcpTools": [
      {
        "name": "status",
        "description": "Report today's goal progress.",
        "inputSchema": {
          "type": "object",
          "properties": {},
          "additionalProperties": false
        }
      }
    ]
  }
}
```

### Top-level fields

| Field | Required | Rules |
| --- | --- | --- |
| `id` | yes | 1-64 chars: lowercase letters, digits, dashes; must start with a letter or digit. Used as the plugin identity and as the prefix for commands (`<id>__<command>`) and MCP tools (`<id>__<tool>`). |
| `name` | yes | Non-empty display name. |
| `version` | yes | Non-empty version string. |
| `description` | no | Shown in Settings -> Plugins. |
| `apiVersion` | yes | Must be `1`. |
| `main` | no | Entry `.js` filename in the plugin folder; defaults to `"index.js"`. Pattern `/^[A-Za-z0-9._-]+\.js$/`. |
| `capabilities` | no | Array of capability names; defaults to `[]`. |
| `contributes` | no | Object with `views`, `pages`, `commands`, `settings`, `mcpTools` and `themes`. Each defaults to `[]`. |

### Capabilities

Capabilities gate Tempus APIs and events. They do not restrict Node.js itself.

| Capability | Grants |
| --- | --- |
| `sessions:read` | `ctx.stats.hoursToday()`, `ctx.sessions.list/get()`, and `session.*` events. |
| `sessions:write` | `ctx.sessions.create/update/delete()`. |
| `pauses:write` | `ctx.pauses.start/stop()`. |
| `activities:read` | `ctx.activities.list/get()` and `activity.*` events. |
| `activities:write` | `ctx.activities.create/update/delete()`. |

Calling an API without its capability rejects with an error such as
`Plugin "my-plugin" requires capability "sessions:read"`. Subscribing to an
event without the matching read capability (or handling an undeclared
command/MCP tool) is rejected asynchronously: the registration call itself
does not throw, but the error is logged and the handler is not registered, so
it never receives events, command invocations, or MCP calls.

### `contributes.themes`

Declare up to 16 themes in the manifest. Each theme needs a unique `id`
following the plugin ID rules, a `title` of 1–100 characters and a `colors`
object with all 12 opaque `#RRGGBB` values shown in the
[Dusk manifest](../examples/plugins/dusk/manifest.json). Set `editable` to
`false` to lock a theme. It defaults to `true`.

Copy the entire `examples/plugins/dusk` folder into the Plugins folder,
reload and enable Dusk, then select **Plum · dusk** in **Settings → Appearance**.
The example needs no build. The host still requires an entry file with
an `activate` function, even when the plugin only declares colors.

Tempus saves edits under `pluginId:themeId`. Keep both IDs stable across
releases. Reset restores the current manifest colors. Disabling the plugin
temporarily selects Tempus dark and preserves the user's overrides.
Export JSON includes the colors so users can import them into My theme
without installing the plugin.

### `contributes.views`

Declares Overview widgets.

| Field | Required | Rules |
| --- | --- | --- |
| `id` | yes | Non-empty; unique among views. Must not collide with a page id. |
| `slot` | yes | Non-empty. v1 renders `overview.widget` on the Overview page; other slot names are accepted by the manifest but have no renderer slot yet. |
| `title` | no | Card heading; falls back to the view id. |

Call `ctx.views.update(viewId, block)` to set or replace the widget snapshot.

### `contributes.pages`

Declares plugin pages reachable at `/plugins/<pluginId>/<pageId>`.

| Field | Required | Rules |
| --- | --- | --- |
| `id` | yes | 1-200 chars: letters, digits, dashes, underscores; must start with a letter or digit. Unique among pages and must not equal any view id. |
| `title` | yes | Non-empty page/sidebar label. |
| `icon` | no | Name of a Lucide icon (for example `Plugin`, `Target`). Unknown names fall back to `Plugin`. |
| `sidebar` | no | Show a navigation item in the sidebar's **Plugins** group. Defaults to `true`. |

Call `ctx.views.update(pageId, block)` to set the page content. Until the
plugin sends a block, the page shows a placeholder.

### `contributes.commands`

| Field | Required | Rules |
| --- | --- | --- |
| `id` | yes | Non-empty; unique among commands. |
| `title` | yes | Label shown in the command palette. |

Register a handler with `ctx.commands.handle(commandId, handler)`. A command
appears in the palette only while the plugin is active and its handler is
registered.

### `contributes.settings`

| Field | Required | Rules |
| --- | --- | --- |
| `key` | yes | Non-empty; unique among settings. |
| `type` | yes | `"string"`, `"number"`, or `"boolean"`. |
| `label` | yes | Non-empty UI label. |
| `description` | no | Help text shown under the control. |
| `default` | no | Must match `type` when present. Used until the user changes the value. |

Settings are edited in **Settings -> Plugins**: strings and numbers use text/
number inputs, booleans use a switch. Values persist across restart. Read them
with `ctx.settings.get(key)` and react to edits with `ctx.settings.onChange`.

### `contributes.mcpTools`

| Field | Required | Rules |
| --- | --- | --- |
| `name` | yes | 1-64 chars: letters, digits, underscores, dashes; starts with a letter or digit; unique among tools. Exposed to MCP clients as `<pluginId>__<name>`. |
| `description` | yes | 1-2000 chars; shown to MCP clients in `tools/list`. |
| `inputSchema` | no | JSON Schema object describing the arguments. If `type` is present it must be `"object"`. Defaults to `{ "type": "object", "properties": {} }`. |

Declare a handler with `ctx.mcp.handle(name, handler)`. The tool appears only
while the plugin is active and the handler is registered.

## Context API

`definePlugin({ activate(ctx) { ... }, deactivate?() { ... } })` receives a
`ctx` bound to the plugin. Every `ctx` call is an RPC message to Tempus main.
`activate` may be async; `deactivate` is optional.

### `ctx.settings`

```ts
const value = await ctx.settings.get<string>("prefix");
ctx.settings.onChange(async (key, value) => {
  // key: changed setting key; value: new value
});
```

`get` returns the effective value (stored value or manifest default) and
rejects if the key is not declared in `contributes.settings`. `onChange`
registers a listener called after the user edits a setting.

### `ctx.views`

```ts
await ctx.views.update("today", ui.text({ text: "Ready" }));
await ctx.views.update("report", ui.list({ items: [] }));
```

`viewId` is a declared view id or a declared page id. For a view, the block
replaces its snapshot rendered in the view's slot. For a page, the block
replaces the page content. The block is validated in main and broadcast to
all windows. Invalid blocks reject the returned promise with the validation
error and leave the previous snapshot intact.

### `ctx.stats`

```ts
const hours = await ctx.stats.hoursToday();
```

Returns total focus hours for the current local calendar day, excluding
pauses. Requires `sessions:read`.

### `ctx.sessions` (requires `sessions:read`; writes require `sessions:write`)

```ts
const page = await ctx.sessions.list({
  meta: {
    page: 1,
    perPage: 10,
    sort: [{ field: "startedAt", direction: "desc" }],
    range: { from: Date.now() - 86_400_000, to: Date.now() },
  },
});
const one = await ctx.sessions.get(page.items[0]?.id ?? "");
const created = await ctx.sessions.create({
  activityId: null,
  title: "Deep work",
  startedAt: Date.now(),
});
await ctx.sessions.update(created.id, { description: "notes" });
await ctx.sessions.delete(created.id);
```

- Timestamps are epoch milliseconds.
- `SessionRecord`: `id`, `activity` (`ActivityRecord | null`), `title`,
  `description?`, `startedAt`, `endedAt` (`number | null`, `null` while
  running), `pauses[]` with `{ id, sessionId, startedAt, endedAt }`.
- `SessionListQuery`: optional `meta` with `page`, `perPage`,
  `sort` (`field`: `startedAt`, `endedAt`, `title`, `description`,
  `activity`, `duration`; `direction`: `asc` or `desc`), and `range`
  (`{ from?, to? }` epoch milliseconds).
- `list` returns `{ items, meta: { page, perPage, total, totalPages, sort, range? } }`.
- `create` DTO: `activityId` (`string | null`), `title`, optional
  `description`, `startedAt`, `endedAt?`, `pauses?`, `id?`.
- `update` DTO: any of `activityId`, `title`, `description`, `startedAt`,
  `endedAt`, `pauseAction` (`"start" | "stop"`). Returns the updated record or
  `null` when not found.
- `delete` returns `true`/`false`.

Use `ctx.pauses` for pause actions (`ctx.pauses.start(sessionId)`,
`ctx.pauses.stop(sessionId)`), which requires `pauses:write`:

```ts
await ctx.pauses.start(sessionId);
await ctx.pauses.stop(sessionId);
```

### `ctx.activities` (requires `activities:read`; writes require `activities:write`)

```ts
const activities = await ctx.activities.list({ search: "work" });
const created = await ctx.activities.create({
  name: "Reading",
  icon: "BookOpen",
});
await ctx.activities.update(created.id, { plannedMinutes: 30 });
await ctx.activities.delete(created.id);
```

- `ActivityRecord`: `id`, `name`, `icon`, optional `color`, `description`,
  `plannedMinutes`, `totalMinutes`, `createdAt`.
- `list(query?)` accepts `search` and `meta` (`page`, `perPage`, `sort` with
  fields `name`, `createdAt`, `plannedMinutes`, `totalMinutes`, `range`).
- `get(id)`, `update(id, dto)`, `delete(id)` behave like session methods.

### `ctx.events`

```ts
ctx.events.on("session.completed", async (session) => {
  // session is a SessionRecord
});
```

Subscribes to main-process domain events. Events are emitted after the
database commit and are delivered as notifications (main does not wait for
the handler). Handler errors are logged by the plugin host. See
[Events and capabilities](#events-and-capabilities).

### `ctx.actions`

```ts
ctx.actions.on("save-note", async (action) => {
  // action.actionId, action.values?, action.payload?
  return { ok: true };
});
```

Handles actions dispatched by `ui.button` and `ui.form` blocks. A button sends
`{ payload }` only when `payload` is defined on the block. A form sends
`{ values }` with submitted field values. The returned value is currently
ignored by the UI; an exception or timeout (10 s) is shown under the control
that triggered it.

### `ctx.commands`

```ts
ctx.commands.handle("refresh", async (args) => {
  // args is null when run from the command palette
  return { ok: true };
});
```

Registers a command handler for a command declared in the manifest. The
command appears in the palette while the plugin is active. Command errors and
timeouts (10 s) show an error notification.

### `ctx.mcp`

```ts
ctx.mcp.handle("status", async (args) => {
  return { ok: true };
});
```

Registers an MCP tool handler for a tool declared in the manifest. `args` is
the parsed arguments object from the MCP client. The return value must be
JSON-serializable and is returned to the client as formatted JSON text. See
[MCP tools](#mcp-tools).

## UI blocks

Build blocks with the `ui` helpers. They are plain objects `{ type, ...props }`
validated in main with strict schemas: unknown props are rejected, limits are
enforced, and nested `stack` blocks are allowed. Builders give TypeScript
autocomplete but validation happens at runtime in Tempus.

| Block | Props and rules |
| --- | --- |
| `ui.stat(props)` | `label` (1-500 chars, required), `value` (string up to 1000 chars or finite number, required), `hint?` (up to 1000), `icon?` (1-100, Lucide icon name). |
| `ui.text(props)` | `text` (up to 10000, required), `variant?`: `"body"` (default), `"muted"`, `"heading"`. |
| `ui.list(props)` | `items` (up to 500, required): each `{ label (up to 1000, required), id? (up to 200), description? (up to 2000), value? (string up to 1000 or finite number) }`; `emptyText?` (up to 1000). |
| `ui.table(props)` | `columns` (up to 100, required): each `{ key (1-200, required), label (up to 500, required) }`; `rows` (up to 500 objects, required); `emptyText?` (up to 1000). Cell values are shown as text; non-primitives are JSON-stringified. |
| `ui.progress(props)` | `label` (up to 1000, required), `value` (finite number, required), `max?` (finite number greater than 0, default `1`), `hint?` (up to 1000). The bar clamps visually to 0-100%. |
| `ui.chart(props)` | `data` (up to 500 points, required): each `{ label (up to 500, required), value (finite number, required) }`; `kind?`: `"line"` or `"bar"`; `label?` (up to 500). |
| `ui.form(props)` | `action` (1-200, required), `fields` (up to 50, required). Each field: `name` (1-200, required), `label` (up to 500, required), `type`: `"text" \| "number" \| "boolean" \| "select"`, `options?` (up to 100 `{ label, value }`, each up to 500), `placeholder?` (up to 500), `required?`. `submitLabel?` (up to 500). |
| `ui.button(props)` | `label` (1-500, required), `action` (1-200, required), `variant?`: `"default"`, `"outline"`, `"ghost"`, `"destructive"`; `disabled?`; `payload?` (any JSON-ish value). |
| `ui.stack(props)` | `direction?`: `"row"` or `"column"` (default `"column"`), `gap?`: `"sm"`, `"md"` (default), or `"lg"`, `children` (up to 50 blocks, required). |

Form submission details:

- Submitted `values` always include required boolean fields (as booleans) and
  any non-empty fields; empty optional fields are omitted.
- `number` fields are parsed with `Number()`; non-numeric input shows a
  validation error in the form. Invalid `select` option values are not
  enforced beyond the rendered choices.
- The internal `action` string does not need to be declared in the manifest;
  handle it with `ctx.actions.on(action, handler)`.

Example widget using a stack, progress, and a form:

```ts
ui.stack({
  direction: "column",
  gap: "md",
  children: [
    ui.progress({ label: `Today: ${hours.toFixed(1)} h`, value: hours, max: 8 }),
    ui.form({
      action: "add-note",
      submitLabel: "Save",
      fields: [
        { name: "title", label: "Title", type: "text", required: true },
        { name: "minutes", label: "Minutes", type: "number" },
        { name: "done", label: "Done", type: "boolean" },
      ],
    }),
  ],
});
```

## Events and capabilities

Subscribe inside `activate`:

| Event | Payload | Required capability |
| --- | --- | --- |
| `session.created` | `SessionRecord` | `sessions:read` |
| `session.updated` | `SessionRecord` | `sessions:read` |
| `session.completed` | `SessionRecord` | `sessions:read` |
| `session.deleted` | `SessionRecord` | `sessions:read` |
| `session.paused` | `SessionRecord` | `sessions:read` |
| `session.resumed` | `SessionRecord` | `sessions:read` |
| `activity.created` | `ActivityRecord` | `activities:read` |
| `activity.updated` | `ActivityRecord` | `activities:read` |
| `activity.deleted` | `ActivityRecord` | `activities:read` |

Events are delivered only while the plugin is running and are cleaned up when
it stops or crashes.

## MCP tools

1. Declare tools in `contributes.mcpTools` with a name, description, and
   optional JSON Schema.
2. Register a handler in `activate`:

```ts
ctx.mcp.handle("status", async (args) => {
  const hours = await ctx.stats.hoursToday();
  return { hours, limit: args.limit ?? 5 };
});
```

While the plugin is active, Tempus's MCP sidecar exposes the tool to MCP
clients as `<pluginId>__<name>` (for example `daily-goal__status`) alongside
the built-in `list_sessions` and `add_session` tools. The handler result is
serialized as pretty-printed JSON text. Handler exceptions and timeouts (30 s)
are returned as MCP tool errors. Disabling, crashing, or reloading away the
plugin removes its tools and notifies MCP clients that support
`notifications/tools/list_changed`.

MCP access requires Tempus to be running (or background MCP enabled in
Settings). Client setup is described in `apps/desktop/README.md` and the
`MCP/` folder.

## Lifecycle, confirmation, and errors

| Situation | Behavior |
| --- | --- |
| Invalid manifest | Plugin listed as **Invalid** with a schema error; it is not started. |
| Enable | Main starts a `utilityProcess`, calls `activate(ctx)` with a 10 s timeout. On success status becomes **Active**. |
| Activation failure/timeout | Plugin status becomes **Crashed** with the error; its process is killed and contributions are cleaned up. |
| Disable | Main calls `deactivate()` (3 s timeout), then kills the process and removes views, pages, sidebar entries, commands, and MCP tools. Settings and enabled/approval state are persisted. |
| Process crash | Tempus keeps running; the plugin shows **Crashed**, logs the error, and offers **Restart**. Its contributions disappear. |
| Reload | Stops running plugins, rescans the plugins folder, and updates invalid/valid entries. Enabled plugins whose code and capabilities still match approval start again. |
| Code or capabilities changed | The approval fingerprint (entry filename + sorted capabilities + entry file bytes) no longer matches, so the plugin is disabled as **Needs confirmation** until enabled and confirmed again. |

Console output from the plugin (`console.log/info/warn/error/debug`) is
forwarded to the Tempus main console and captured in the plugin row's log
panel (the latest 200 lines are stored; the UI shows the last 50).

Operation timeouts: activation 10 s, deactivation 3 s, actions and commands
10 s, MCP tool calls 30 s, and RPC calls from the plugin process to main 10 s.

Settings persist in the app's user data folder (`plugins-state.json`) along
with enabled/approval state; plugin files are not modified.

## Examples

- `examples/plugins/log-test` — full tour: Overview widget, page with sidebar
  item and actions, command, setting, session event logging, and `status` MCP
  tool. See [`examples/plugins/log-test/README.md`](../examples/plugins/log-test/README.md).
- `examples/plugins/daily-goal` — compact starting point: goal progress widget,
  `goalHours` setting, `refresh` command, and `daily-goal__status` MCP tool.
  See [`examples/plugins/daily-goal/README.md`](../examples/plugins/daily-goal/README.md).

Build both from `apps/desktop`:

```bash
npm install
npm run build:examples
```

## Troubleshooting

- **Invalid plugin** — hover/read the error in the plugin row. Common causes:
  duplicate view/page/command/setting/MCP tool ids, page id equal to a view
  id, `apiVersion` not `1`, wrong `default` type for a setting, entry file
  missing, or an `inputSchema.type` that is not `"object"`.
- **`requires capability "..."`** — add the capability to manifest
  `capabilities` and confirm the plugin again (capability changes require
  confirmation).
- **Plugin crashes on load** — make sure `index.js` is a CommonJS bundle with
  `export default definePlugin(...)`, and that SDK dependencies were bundled.
  Check the plugin row logs and the main process console.
- **Widget/page doesn't update** — call `ctx.views.update(id, block)` with a
  view or page id declared in the manifest and a valid block. Check the plugin
  logs for validation errors.
- **Button/form does nothing** — register `ctx.actions.on(actionId, handler)`.
  The `action` string in the block must match the handler id.
- **Command missing from palette** — declare it in `contributes.commands` and
  call `ctx.commands.handle(id, handler)` while the plugin is active.
- **MCP tool missing** — declare it in `contributes.mcpTools`, call
  `ctx.mcp.handle(name, handler)`, confirm the plugin is **Active**, and
  reconnect/reload the MCP client. Tempus must be running.
- **Changed plugin won't start after Reload** — code or capability changes
  require pressing **Enable**/**Confirm** again.
