import { z } from "zod/mini";
import type { ShortcutBinding } from "@/shared/lib/utils/shortcut";
import { preferenceGroup } from "./preferenceGroup";

const shortcutBindingSchema = z.object({
  key: z.string().check(z.minLength(1)),
  ctrl: z.boolean(),
  alt: z.boolean(),
  shift: z.boolean(),
});

function shortcut(key: string, ctrl = false, alt = false, shift = false) {
  const binding: ShortcutBinding = { key, ctrl, alt, shift };
  return z.catch(shortcutBindingSchema, binding);
}

export const shortcutsSchema = preferenceGroup({
  openPalette: shortcut("k", true),
  navOverview: shortcut("1", true),
  navSessions: shortcut("2", true),
  navStatistics: shortcut("3", true),
  navActivities: shortcut("4", true),
  navSettings: shortcut("5", true),
  createActivity: shortcut("a", true),
  createRecord: shortcut("n", false, true),
  startSession: shortcut("s", true),
  togglePause: shortcut("p", true),
  endSession: shortcut("e", true),
  toggleFullscreen: shortcut("F11"),
});

export const DEFAULT_SHORTCUTS = shortcutsSchema.parse({});
export type ShortcutAction = keyof typeof DEFAULT_SHORTCUTS;
