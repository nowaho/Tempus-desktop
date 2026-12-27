import { useEffect } from "react";
import type { ShortcutBinding } from "@/shared/lib/utils/shortcut";
import type { ShortcutAction } from "@/shared/model/preferences";

const MODIFIER_KEYS = new Set(["Control", "Shift", "Alt", "Meta"]);

interface ShortcutRecorderOptions {
  /** Action currently waiting for a key combination, or null when idle. */
  recording: ShortcutAction | null;
  onCapture: (action: ShortcutAction, shortcut: ShortcutBinding) => void;
  onError: (message: string) => void;
  onCancel: () => void;
}

/** Listens for the next key combination while a shortcut row is recording. */
export function useShortcutRecorder({
  recording,
  onCapture,
  onError,
  onCancel,
}: ShortcutRecorderOptions) {
  useEffect(() => {
    if (!recording) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      // Stop here so recording does not trigger app hotkeys or browser defaults.
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.repeat) return;

      if (event.key === "Escape") {
        onCancel();
        return;
      }

      // Wait for the first non-modifier key of the combination.
      if (MODIFIER_KEYS.has(event.key)) return;

      if (event.metaKey) {
        onError("The Windows or Command key cannot be used in shortcuts.");
        return;
      }

      const shortcut: ShortcutBinding = {
        key: event.key === " " ? "Space" : event.key,
        ctrl: event.ctrlKey,
        alt: event.altKey,
        shift: event.shiftKey,
      };

      // Any non-modifier key is allowed as a shortcut; conflicts are swapped in
      // the settings handler so single keys stay usable when a control is not focused.
      onCapture(recording, shortcut);
    };

    // Space/Enter activate the focused record button on keyup; swallow it too.
    const handleKeyUp = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopImmediatePropagation();
    };

    window.addEventListener("keydown", handleKeyDown, true);
    window.addEventListener("keyup", handleKeyUp, true);
    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
      window.removeEventListener("keyup", handleKeyUp, true);
    };
  }, [recording, onCapture, onError, onCancel]);
}
