import { useSyncExternalStore } from "react";
import { replaceEqualDeep } from "@tanstack/react-query";
import type { PluginContributions } from "shared/plugins/ui";
import { pluginsApi } from "@/shared/ipc/plugins";

type Snapshot = PluginContributions & { error: string | null };

const empty: Snapshot = {
  revision: 0,
  views: [],
  activityIcons: [],
  pages: [],
  commands: [],
  themes: [],
  error: null,
};

let snapshot = empty;
const listeners = new Set<() => void>();
let disconnect: (() => void) | undefined;

function publish(next: Snapshot) {
  snapshot = next;
  for (const listener of listeners) listener();
}

// One IPC subscription per window, shared by the theme provider and plugin UI.
function connect() {
  let active = true;
  function apply(next: PluginContributions) {
    if (!active || next.revision < snapshot.revision) return;
    publish({
      ...next,
      // Widget updates must not reapply the palette or redraw charts.
      activityIcons: replaceEqualDeep(snapshot.activityIcons, next.activityIcons),
      themes: replaceEqualDeep(snapshot.themes, next.themes),
      error: null,
    });
  }

  const unsubscribe = pluginsApi.onViewChanged(apply);
  void pluginsApi.getContributions().then(apply, (error: unknown) => {
    if (active && snapshot === empty) {
      publish({ ...empty, error: error instanceof Error ? error.message : String(error) });
    }
  });

  return () => {
    active = false;
    unsubscribe();
    snapshot = empty;
  };
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  disconnect ??= connect();
  return () => {
    listeners.delete(listener);
    if (!listeners.size) {
      disconnect?.();
      disconnect = undefined;
    }
  };
}

export function usePluginContributions() {
  return useSyncExternalStore(subscribe, () => snapshot);
}

export function usePluginThemes() {
  return useSyncExternalStore(subscribe, () => snapshot.themes);
}

export function usePluginActivityIcons() {
  return useSyncExternalStore(subscribe, () => snapshot.activityIcons);
}
