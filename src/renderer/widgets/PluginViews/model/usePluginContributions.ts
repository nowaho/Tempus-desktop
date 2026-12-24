import { useEffect, useState } from "react";
import type {
  PluginContributions,
  PluginViewSnapshot,
} from "shared/plugins/ui";
import { pluginsApi } from "@/shared/ipc/plugins";

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Load the current view snapshots once and follow every later registry
 * broadcast. Revision numbers keep an in-flight initial fetch from
 * overwriting a newer view update.
 */
export function usePluginContributions(): {
  views: PluginViewSnapshot[];
  error: string | null;
} {
  const [contributions, setContributions] = useState<PluginContributions>({
    revision: 0,
    views: [],
  });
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

  return { views: contributions.views, error };
}
