import { definePlugin, ui } from "@tempus/plugin-sdk";

const MIN_GOAL_HOURS = 0.5;
const MAX_GOAL_HOURS = 24;

function normalizeGoalHours(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    return 6;
  }
  return Math.min(MAX_GOAL_HOURS, Math.max(MIN_GOAL_HOURS, value));
}

function roundHours(value: number): number {
  return Number(value.toFixed(2));
}

export default definePlugin({
  async activate(ctx) {
    const readGoalHours = async (): Promise<number> =>
      normalizeGoalHours(await ctx.settings.get<number>("goalHours"));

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
          Math.round((hours / goalHours) * 100),
        ),
        reached: hours >= goalHours,
      };
    };

    const render = async () => {
      const status = await buildStatus();
      const hint = status.reached
        ? "Goal reached"
        : `${status.remainingHours.toFixed(2)} h remaining`;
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
              hint,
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
      console.log(
        `[daily-goal] session.completed: ${session.title || session.id}`,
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
        `[daily-goal] mcp status: ${status.hoursToday} / ${status.goalHours} h`,
      );
      return status;
    });

    console.log("[daily-goal] activated");
    await render();
  },
  deactivate() {
    console.log("[daily-goal] deactivated");
  },
});
