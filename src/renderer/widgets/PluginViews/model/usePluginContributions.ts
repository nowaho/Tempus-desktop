import { useEffect, useState } from "react";
import type {
  PluginCommandSnapshot,
  PluginContributions,
  PluginPageSnapshot,
  PluginViewSnapshot,
} from "shared/plugins/ui";
import { pluginsApi } from "@/shared/ipc/plugins";

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

const emptyContributions: PluginContributions = {
  revision: 0,
  themes: [],
  views: [],
  pages: [],
  commands: [],
};

/**
 * Load the current contributions once and follow every later registry
 * broadcast. Revision numbers keep an in-flight initial fetch from
 * overwriting a newer update.
 */
export function usePluginContributions(): {
  themes: PluginContributions["themes"];
  views: PluginViewSnapshot[];
  pages: PluginPageSnapshot[];
  commands: PluginCommandSnapshot[];
  error: string | null;
} {
  const [contributions, setContributions] =
    useState<PluginContributions>(emptyContributions);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const apply = (next: PluginContributions) => {
      setContributions((current) =>
        next.revision >= current.revision ? next : current,
      );
    };

    const unsubscribe = pluginsApi.onViewChanged((next) => {
      if (!active) return;
      setError(null);
      apply(next);
    });

    void pluginsApi
      .getContributions()
      .then((next) => {
        if (!active) return;
        setError(null);
        apply(next);
      })
      .catch((loadError: unknown) => {
        if (active) setError(errorMessage(loadError));
      });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return {
    themes: contributions.themes,
    views: contributions.views,
    pages: contributions.pages,
    commands: contributions.commands,
    error,
  };
}
