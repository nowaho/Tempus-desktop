import { z } from "zod/mini";
import { preferenceGroup } from "./preferenceGroup";

export const SESSION_TIMER_TEXT_SIZE_LIMITS = { min: 32, max: 325 } as const;

export const sessionsSchema = preferenceGroup({
  showSidebarInSessionsFullscreen: z.catch(z.boolean(), false),
  showForm: z.catch(z.boolean(), true),
  showTimerControls: z.catch(z.boolean(), true),
  showPauseDuration: z.catch(z.boolean(), true),
  selectFirstActiveSession: z.catch(z.boolean(), true),
  timerTextSize: z.catch(
    z.int().check(
      z.minimum(SESSION_TIMER_TEXT_SIZE_LIMITS.min),
      z.maximum(SESSION_TIMER_TEXT_SIZE_LIMITS.max),
    ),
    128,
  ),
});
