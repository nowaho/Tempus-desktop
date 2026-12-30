import { z } from "zod/mini";
import { appearanceSchema } from "./appearance";
import { sessionsSchema } from "./sessions";
import { sidebarSchema } from "./sidebar";
import { fastStartSchema } from "./fastStart";
import { timerWindowSchema } from "./timerWindow";
import { shortcutsSchema } from "./shortcuts";
import { mcpSchema } from "./mcp";

export { SESSION_TIMER_TEXT_SIZE_LIMITS } from "./sessions";
export { TIMER_WINDOW_TEXT_SIZE_LIMITS } from "./timerWindow";
export { DEFAULT_SHORTCUTS, type ShortcutAction } from "./shortcuts";
export type { ShortcutBinding } from "@/shared/lib/utils/shortcut";

export const preferencesSchema = z.object({
  appearance: appearanceSchema,
  sessions: sessionsSchema,
  sidebar: sidebarSchema,
  fastStart: fastStartSchema,
  timerWindow: timerWindowSchema,
  shortcuts: shortcutsSchema,
  mcp: mcpSchema,
});

export type UiPreferences = z.infer<typeof preferencesSchema>;

/*
 * Add a setting to its group's schema with a fallback for missing or invalid values.
 * For a new group, define it in a sibling file using preferenceGroup(), then
 * register it above. The preference hooks infer group names, keys and values.
 */
