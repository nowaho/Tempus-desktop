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

// packages/plugin-sdk/src/index.ts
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
    ctx.settings.onChange(async (key) => {
      const prefix = await ctx.settings.get("prefix");
      console.log(`${prefix} setting changed: ${key}`);
      await render();
    });
    console.log("[log-test] activated");
    await render();
  },
  deactivate() {
    console.log("[log-test] deactivated");
  }
});
