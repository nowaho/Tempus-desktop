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

      const recent = await ctx.sessions.list({
        meta: {
          page: 1,
          perPage: 5,
          sort: [{ field: "startedAt", direction: "desc" }],
        },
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
              icon: "Clock",
            }),
            ui.list({
              emptyText: "No sessions yet.",
              items: recent.items.map((session) => ({
                id: session.id,
                label: session.title || "Untitled session",
                description: new Date(session.startedAt).toLocaleString(),
                value:
                  session.endedAt !== null
                    ? `${(((session.endedAt - session.startedAt) - session.pauses.reduce((total, pause) => total + ((pause.endedAt ?? session.endedAt ?? session.startedAt) - pause.startedAt), 0)) / 3_600_000).toFixed(1)} h`
                    : "active",
              })),
            }),
            ui.button({
              label: "Refresh page",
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

    ctx.commands.handle("refresh", async () => {
      const prefix = await ctx.settings.get<string>("prefix");
      console.log(`${prefix} refresh command`);
      await render();
      return { ok: true };
    });

    ctx.settings.onChange(async (key) => {
      const prefix = await ctx.settings.get<string>("prefix");
      console.log(`${prefix} setting changed: ${key}`);
      await render();
    });

    ctx.mcp.handle("status", async (args) => {
      const hours = await ctx.stats.hoursToday();
      const prefix = await ctx.settings.get<string>("prefix");
      const requestedLimit =
        typeof args.limit === "number" && Number.isFinite(args.limit)
          ? Math.floor(args.limit)
          : 5;
      const limit = Math.min(20, Math.max(1, requestedLimit));
      const recent = await ctx.sessions.list({
        meta: {
          page: 1,
          perPage: limit,
          sort: [{ field: "startedAt", direction: "desc" }],
        },
      });
      console.log(`${prefix} mcp status requested`);
      return {
        prefix,
        hoursToday: Number(hours.toFixed(2)),
        recentSessions: recent.items.map((session) => {
          const pausedMs =
            session.endedAt !== null
              ? session.pauses.reduce(
                  (total, pause) =>
                    total +
                    ((pause.endedAt ?? session.endedAt ?? session.startedAt) -
                      pause.startedAt),
                  0,
                )
              : 0;
          return {
            id: session.id,
            title: session.title || "Untitled session",
            startedAt: new Date(session.startedAt).toISOString(),
            endedAt:
              session.endedAt !== null
                ? new Date(session.endedAt).toISOString()
                : null,
            durationHours:
              session.endedAt !== null
                ? Number(
                    (
                      (session.endedAt - session.startedAt - pausedMs) /
                      3_600_000
                    ).toFixed(2),
                  )
                : null,
          };
        }),
      };
    });

    console.log("[log-test] activated");
    await render();
  },
  deactivate() {
    console.log("[log-test] deactivated");
  },
});
