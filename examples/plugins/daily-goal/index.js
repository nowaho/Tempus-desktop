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

// examples/plugins/daily-goal/src/index.ts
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

// examples/plugins/daily-goal/src/index.ts
var MIN_GOAL_HOURS = 0.5;
var MAX_GOAL_HOURS = 24;
function normalizeGoalHours(value) {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    return 6;
  }
  return Math.min(MAX_GOAL_HOURS, Math.max(MIN_GOAL_HOURS, value));
}
function roundHours(value) {
  return Number(value.toFixed(2));
}
var index_default = definePlugin({
  async activate(ctx) {
    const readGoalHours = async () => normalizeGoalHours(await ctx.settings.get("goalHours"));
    const buildStatus = async () => {
      const hours = await ctx.stats.hoursToday();
      const goalHours = await readGoalHours();
      const remainingHours = Math.max(0, goalHours - hours);
      return {
        hoursToday: roundHours(hours),
        goalHours: roundHours(goalHours),
        remainingHours: roundHours(remainingHours),
        progressPercent: Math.min(
          100,
          Math.round(hours / goalHours * 100)
        ),
        reached: hours >= goalHours
      };
    };
    const render = async () => {
      const status = await buildStatus();
      const hint = status.reached ? "Goal reached" : `${status.remainingHours.toFixed(2)} h remaining`;
      await ctx.views.update(
        "today",
        ui.stack({
          direction: "column",
          gap: "md",
          children: [
            ui.progress({
              label: `Daily goal: ${status.hoursToday.toFixed(2)} / ${status.goalHours.toFixed(2)} h`,
              value: status.hoursToday,
              max: status.goalHours,
              hint
            }),
            ui.button({
              label: "Refresh",
              action: "refresh",
              variant: "outline"
            })
          ]
        })
      );
    };
    ctx.events.on("session.completed", async (session) => {
      console.log(
        `[daily-goal] session.completed: ${session.title || session.id}`
      );
      await render();
    });
    ctx.settings.onChange(async (key) => {
      console.log(`[daily-goal] setting changed: ${key}`);
      await render();
    });
    ctx.actions.on("refresh", async () => {
      console.log("[daily-goal] refresh action");
      await render();
    });
    ctx.commands.handle("refresh", async () => {
      console.log("[daily-goal] refresh command");
      await render();
      return { ok: true };
    });
    ctx.mcp.handle("status", async () => {
      const status = await buildStatus();
      console.log(
        `[daily-goal] mcp status: ${status.hoursToday} / ${status.goalHours} h`
      );
      return status;
    });
    console.log("[daily-goal] activated");
    await render();
  },
  deactivate() {
    console.log("[daily-goal] deactivated");
  }
});
