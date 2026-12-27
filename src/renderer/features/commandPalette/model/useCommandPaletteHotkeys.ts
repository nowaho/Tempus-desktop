import { useEffect } from "react";
import {
  isEditableTarget,
  isInteractiveTarget,
  isPlainShortcut,
  matchesShortcut,
  type ShortcutBinding,
} from "@/shared/lib/utils/shortcut";
import type {
  PaletteCommand,
  PaletteSection,
  PaletteShortcut,
} from "./types";

interface CommandPaletteHotkeysOptions {
  sections: PaletteSection[];
  openShortcut: PaletteShortcut;
  onToggle: () => void;
  onRun: (command: PaletteCommand) => void;
}

function findShortcutCommand(
  sections: PaletteSection[],
  event: KeyboardEvent,
): PaletteCommand | null {
  for (const section of sections) {
    for (const item of section.items) {
      if (!item.shortcut || !matchesShortcut(event, item.shortcut)) continue;
      if (item.when && !item.when()) continue;
      return item;
    }
  }
  return null;
}

/**
 * Plain-key shortcuts belong to the focused control first, so Space/Enter and
 * letters keep working on a focused button, link, or input. Modified shortcuts
 * and function keys still run from anywhere except text fields.
 */
function shouldIgnoreTarget(
  event: KeyboardEvent,
  shortcut: ShortcutBinding,
  allowModifiedInEditable: boolean,
): boolean {
  const plain = isPlainShortcut(shortcut);
  if (isEditableTarget(event.target)) return !allowModifiedInEditable || plain;
  if (!plain) return false;

  const active = document.activeElement;
  const target = event.target;
  return (
    isInteractiveTarget(target) ||
    (target === document.body && isInteractiveTarget(active))
  );
}

/** Registers the palette toggle and the shortcuts declared in the command config. */
export function useCommandPaletteHotkeys({
  sections,
  openShortcut,
  onToggle,
  onRun,
}: CommandPaletteHotkeysOptions) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (matchesShortcut(event, openShortcut)) {
        if (!shouldIgnoreTarget(event, openShortcut, true)) {
          event.preventDefault();
          onToggle();
          return;
        }
      }

      // Action shortcuts must not steal keys such as Ctrl+A while typing.
      if (isEditableTarget(event.target)) return;

      const command = findShortcutCommand(sections, event);
      if (!command?.shortcut) return;
      if (shouldIgnoreTarget(event, command.shortcut, false)) return;

      event.preventDefault();
      onRun(command);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [sections, openShortcut, onToggle, onRun]);
}
