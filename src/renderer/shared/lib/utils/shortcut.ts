/** Portable representation of one keyboard shortcut stored in preferences. */
export interface ShortcutBinding {
  /** `KeyboardEvent.key` value; case-insensitive for single characters. */
  key: string;
  ctrl: boolean;
  alt: boolean;
  shift: boolean;
}

export function normalizeShortcutKey(key: string): string {
  return (key === " " ? "Space" : key).toLowerCase();
}

export function isSameShortcut(
  left: ShortcutBinding,
  right: ShortcutBinding,
): boolean {
  return (
    normalizeShortcutKey(left.key) === normalizeShortcutKey(right.key) &&
    left.ctrl === right.ctrl &&
    left.alt === right.alt &&
    left.shift === right.shift
  );
}

export function matchesShortcut(
  event: KeyboardEvent,
  shortcut: ShortcutBinding,
): boolean {
  return (
    normalizeShortcutKey(event.key) === normalizeShortcutKey(shortcut.key) &&
    event.ctrlKey === shortcut.ctrl &&
    event.altKey === shortcut.alt &&
    event.shiftKey === shortcut.shift &&
    !event.metaKey
  );
}

export function formatShortcut(shortcut: ShortcutBinding): string {
  const modifiers: string[] = [];
  if (shortcut.ctrl) modifiers.push("Ctrl");
  if (shortcut.alt) modifiers.push("Alt");
  if (shortcut.shift) modifiers.push("Shift");

  const key = shortcut.key === " " ? "Space" : shortcut.key;
  const displayKey = key.length === 1 ? key.toUpperCase() : key;
  return [...modifiers, displayKey].join("+");
}

/** Whether keyboard events from this target belong to a text field. */
export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;

  return (
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT"
  );
}

const INTERACTIVE_SELECTOR = [
  "button",
  "a[href]",
  "summary",
  "input",
  "select",
  "textarea",
  "[contenteditable='true']",
  "[role='button']",
  "[role='link']",
  "[role='option']",
  "[role='menuitem']",
  "[role='tab']",
  "[role='checkbox']",
  "[role='switch']",
  "[role='slider']",
].join(",");

/** Whether the element that has focus is a control that handles keys itself. */
export function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || target.matches(INTERACTIVE_SELECTOR);
}

/** Single-key shortcut (letter, symbol, Space, etc.) without Ctrl/Alt/F-key. */
export function isPlainShortcut(shortcut: ShortcutBinding): boolean {
  if (shortcut.ctrl || shortcut.alt) return false;
  return !/^F([1-9]|1[0-9]|2[0-4])$/i.test(shortcut.key);
}
