var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// examples/plugins/log-test/src/index.ts
var index_exports = {};
__export(index_exports, {
  default: () => index_default
});
module.exports = __toCommonJS(index_exports);

// packages/plugin-sdk/dist/ui.js
function block(type, props) {
  return { type, ...props };
}
var ui = {
  stat: (props) => block("stat", props),
  text: (props) => block("text", props),
  list: (props) => block("list", props),
  table: (props) => block("table", props),
  progress: (props) => block("progress", props),
  chart: (props) => block("chart", props),
  form: (props) => block("form", props),
  button: (props) => block("button", props),
  stack: (props) => block("stack", props)
};

// packages/plugin-sdk/dist/context.js
function definePlugin(definition) {
  return definition;
}

// examples/plugins/log-test/src/index.ts
var index_default = definePlugin({
  async activate(ctx) {
    const render = async () => {
      const hours = await ctx.stats.hoursToday();
      const prefix = await ctx.settings.get("prefix");
      await ctx.views.update(
        "today",
        ui.stack({
          direction: "column",
          gap: "md",
          children: [
            ui.progress({
              label: `${prefix} ${hours.toFixed(1)} h today`,
              value: hours,
              max: 8
            }),
            ui.button({
              label: "Refresh",
              action: "refresh",
              variant: "outline"
            })
          ]
        })
      );
      const recent = await ctx.sessions.list({
        meta: {
          page: 1,
          perPage: 5,
          sort: [{ field: "startedAt", direction: "desc" }]
        }
      });
      await ctx.views.update(
        "report",
        ui.stack({
          direction: "column",
          gap: "md",
          children: [
            ui.stat({
              label: `${prefix} today`,
              value: `${hours.toFixed(1)} h`,
              hint: "Total focus time for the current local day.",
              icon: "Clock"
            }),
            ui.list({
              emptyText: "No sessions yet.",
              items: recent.items.map((session) => ({
                id: session.id,
                label: session.title || "Untitled session",
                description: new Date(session.startedAt).toLocaleString(),
                value: session.endedAt !== null ? `${((session.endedAt - session.startedAt - session.pauses.reduce((total, pause) => total + ((pause.endedAt ?? session.endedAt ?? session.startedAt) - pause.startedAt), 0)) / 36e5).toFixed(1)} h` : "active"
              }))
            }),
            ui.button({
              label: "Refresh page",
              action: "refresh",
              variant: "outline"
            })
          ]
        })
      );
    };
    ctx.events.on("session.completed", async (session) => {
      const prefix = await ctx.settings.get("prefix");
      console.log(
        `${prefix} session.completed: ${session.title} (${session.id})`
      );
      await render();
    });
    ctx.actions.on("refresh", async () => {
      const prefix = await ctx.settings.get("prefix");
      console.log(`${prefix} refresh action`);
      await render();
    });
    ctx.commands.handle("refresh", async () => {
      const prefix = await ctx.settings.get("prefix");
      console.log(`${prefix} refresh command`);
      await render();
      return { ok: true };
    });
    ctx.settings.onChange(async (key) => {
      const prefix = await ctx.settings.get("prefix");
      console.log(`${prefix} setting changed: ${key}`);
      await render();
    });
    ctx.mcp.handle("status", async (args) => {
      const hours = await ctx.stats.hoursToday();
      const prefix = await ctx.settings.get("prefix");
      const requestedLimit = typeof args.limit === "number" && Number.isFinite(args.limit) ? Math.floor(args.limit) : 5;
      const limit = Math.min(20, Math.max(1, requestedLimit));
      const recent = await ctx.sessions.list({
        meta: {
          page: 1,
          perPage: limit,
          sort: [{ field: "startedAt", direction: "desc" }]
        }
      });
      console.log(`${prefix} mcp status requested`);
      return {
        prefix,
        hoursToday: Number(hours.toFixed(2)),
        recentSessions: recent.items.map((session) => {
          const pausedMs = session.endedAt !== null ? session.pauses.reduce(
            (total, pause) => total + ((pause.endedAt ?? session.endedAt ?? session.startedAt) - pause.startedAt),
            0
          ) : 0;
          return {
            id: session.id,
            title: session.title || "Untitled session",
            startedAt: new Date(session.startedAt).toISOString(),
            endedAt: session.endedAt !== null ? new Date(session.endedAt).toISOString() : null,
            durationHours: session.endedAt !== null ? Number(
              ((session.endedAt - session.startedAt - pausedMs) / 36e5).toFixed(2)
            ) : null
          };
        })
      };
    });
    console.log("[log-test] activated");
    await render();
  },
  deactivate() {
    console.log("[log-test] deactivated");
  }
});
