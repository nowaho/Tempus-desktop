import { definePlugin, ui } from "@tempus/plugin-sdk";

export default definePlugin({
  async activate(ctx) {
    const render = async () => {
      const hours = await ctx.stats.hoursToday();
      const prefix = await ctx.settings.get<string>("prefix");
      await ctx.views.update(
        "today",
        ui.stack({
          direction: "column",
          gap: "md",
          children: [
            ui.progress({
              label: `${prefix} ${hours.toFixed(1)} h today`,
              value: hours,
              max: 8,
            }),
            ui.button({
              label: "Refresh",
              action: "refresh",
              variant: "outline",
            }),
          ],
        }),
      );
    };

    ctx.events.on("session.completed", async (session) => {
      const prefix = await ctx.settings.get<string>("prefix");
      console.log(
        `${prefix} session.completed: ${session.title} (${session.id})`,
      );
      await render();
    });

    ctx.actions.on("refresh", async () => {
      const prefix = await ctx.settings.get<string>("prefix");
      console.log(`${prefix} refresh action`);
      await render();
    });

    ctx.settings.onChange(async (key) => {
      const prefix = await ctx.settings.get<string>("prefix");
      console.log(`${prefix} setting changed: ${key}`);
      await render();
    });

    console.log("[log-test] activated");
    await render();
  },
  deactivate() {
    console.log("[log-test] deactivated");
  },
});
