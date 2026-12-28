import { useEffect, useState } from "react";
import type { PluginInfo, PluginsSnapshot } from "shared/plugins/types";
import { pluginsApi } from "@/shared/ipc/plugins";

import { errorMessage, isEnabledStatus } from "./pluginStatus";

type BusyAction = {
  id: string;
  action: "toggle" | "restart";
};

export function usePluginsPreference() {
  const [snapshot, setSnapshot] = useState<PluginsSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloading, setReloading] = useState(false);
  const [reloadSpin, setReloadSpin] = useState(0);
  const [openingFolder, setOpeningFolder] = useState(false);
  const [busy, setBusy] = useState<BusyAction | null>(null);
  const [pendingPlugin, setPendingPlugin] = useState<PluginInfo | null>(null);

  useEffect(() => {
    let active = true;

    const unsubscribe = pluginsApi.onChanged((next) => {
      if (active) setSnapshot(next);
    });

    void pluginsApi
      .list()
      .then((next) => {
        if (active) setSnapshot(next);
      })
      .catch((listError: unknown) => {
        if (active) setError(errorMessage(listError));
      });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  async function reload() {
    setReloading(true);
    setReloadSpin((count) => count + 1);
    setError(null);
    try {
      setSnapshot(await pluginsApi.reload());
    } catch (reloadError) {
      setError(errorMessage(reloadError));
    } finally {
      setReloading(false);
    }
  }

  async function openFolder() {
    setOpeningFolder(true);
    setError(null);
    try {
      const result = await pluginsApi.openFolder();
      if (!result.ok) {
        setError(result.error ?? "Could not open plugins folder");
      }
    } catch (openError) {
      setError(errorMessage(openError));
    } finally {
      setOpeningFolder(false);
    }
  }

  async function updateEnabled(
    pluginId: string,
    enabled: boolean,
  ): Promise<boolean> {
    setBusy({ id: pluginId, action: "toggle" });
    setError(null);
    try {
      setSnapshot(await pluginsApi.setEnabled(pluginId, enabled));
      return true;
    } catch (updateError) {
      setError(errorMessage(updateError));
      return false;
    } finally {
      setBusy(null);
    }
  }

  async function restart(plugin: PluginInfo) {
    setBusy({ id: plugin.id, action: "restart" });
    setError(null);
    try {
      setSnapshot(await pluginsApi.restart(plugin.id));
    } catch (restartError) {
      setError(errorMessage(restartError));
    } finally {
      setBusy(null);
    }
  }

  function toggle(plugin: PluginInfo) {
    if (isEnabledStatus(plugin.status)) {
      void updateEnabled(plugin.id, false);
    } else {
      setPendingPlugin(plugin);
    }
  }

  async function confirmEnable() {
    if (!pendingPlugin) return;
    const enabled = await updateEnabled(pendingPlugin.id, true);
    if (enabled) setPendingPlugin(null);
  }

  function clearPendingPlugin() {
    setPendingPlugin(null);
  }

  return {
    plugins: snapshot?.plugins ?? [],
    hasSnapshot: snapshot !== null,
    error,
    reloading,
    reloadSpin,
    openingFolder,
    busy,
    pendingPlugin,
    setSnapshot,
    reload,
    openFolder,
    restart,
    toggle,
    confirmEnable,
    clearPendingPlugin,
  };
}
