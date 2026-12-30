import { z } from "zod/mini";
import { preferenceGroup } from "./preferenceGroup";

export const TIMER_WINDOW_TEXT_SIZE_LIMITS = { min: 16, max: 120 } as const;

export const timerWindowSchema = preferenceGroup({
  textSize: z.catch(
    z.int().check(
      z.minimum(TIMER_WINDOW_TEXT_SIZE_LIMITS.min),
      z.maximum(TIMER_WINDOW_TEXT_SIZE_LIMITS.max),
    ),
    36,
  ),
  resizeToText: z.catch(z.boolean(), true),
  backgroundColor: z.catch(z.string(), ""),
  fontColor: z.catch(z.string(), ""),
});
