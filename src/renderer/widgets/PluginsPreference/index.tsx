import { useEffect, useState } from "react";
import type {
  PluginInfo,
  PluginsSnapshot,
  PluginStatus,
} from "shared/plugins/types";
import { PLUGIN_CAPABILITY_INFO } from "shared/plugins/types";
import { pluginsApi } from "@/shared/ipc/plugins";
import { cn } from "@/shared/lib/utils";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/shared/ui";

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function statusLabel(status: PluginStatus): string {
  switch (status) {
    case "enabled":
      return "Enabled";
    case "needs-confirmation":
      return "Needs confirmation";
    case "invalid":
      return "Invalid";
    default:
      return "Disabled";
  }
}

function statusClass(status: PluginStatus): string {
  switch (status) {
    case "enabled":
      return "border-emerald-500/40 text-emerald-400";
    case "needs-confirmation":
      return "border-yellow-500/40 text-yellow-400";
    case "invalid":
      return "border-destructive/40 text-destructive";
    default:
      return "border-border text-muted-foreground";
  }
}

function PluginRow({
  plugin,
  busy,
  onToggle,
}: {
  plugin: PluginInfo;
  busy: boolean;
  onToggle: (plugin: PluginInfo) => void;
}) {
  const canToggle = plugin.status !== "invalid";
  const enableLabel =
    plugin.status === "needs-confirmation" ? "Confirm" : "Enable";

  return (
    <li className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-base font-semibold">{plugin.name}</span>
            {plugin.version && (
              <span className="text-xs text-muted-foreground">
                v{plugin.version}
              </span>
            )}
            <span
              className={cn(
                "rounded-full border px-2 py-0.5 text-xs",
                statusClass(plugin.status),
              )}
            >
              {statusLabel(plugin.status)}
            </span>
          </div>
          {plugin.description && (
            <p className="mt-1 text-sm text-muted-foreground">
              {plugin.description}
            </p>
          )}
        </div>
        {canToggle && (
          <Button
            variant={plugin.status === "enabled" ? "outline" : "default"}
            size="sm"
            disabled={busy}
            onClick={() => onToggle(plugin)}
          >
            {busy
              ? "Working..."
              : plugin.status === "enabled"
                ? "Disable"
                : enableLabel}
          </Button>
        )}
      </div>

      {plugin.status === "invalid" && plugin.error && (
        <p className="break-words text-sm text-destructive">{plugin.error}</p>
      )}
      {plugin.status === "needs-confirmation" && (
        <p className="text-sm text-yellow-400">
          The plugin code or its permissions changed. Confirm the new
          permissions to enable it again.
        </p>
      )}

      {plugin.capabilities.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {plugin.capabilities.map((capability) => (
            <span
              key={capability}
              className="rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground"
              title={PLUGIN_CAPABILITY_INFO[capability].description}
            >
              {PLUGIN_CAPABILITY_INFO[capability].title}
            </span>
          ))}
        </div>
      )}

      {plugin.manifest && (
        <p className="text-xs text-muted-foreground">
          {plugin.id} · {plugin.manifest.contributes.views.length} views ·{" "}
          {plugin.manifest.contributes.commands.length} commands ·{" "}
          {plugin.manifest.contributes.settings.length} settings
        </p>
      )}
      <p className="break-all text-xs text-muted-foreground">{plugin.dir}</p>
    </li>
  );
}

export function PluginsPreference() {
  const [snapshot, setSnapshot] = useState<PluginsSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloading, setReloading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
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

  async function handleReload() {
    setReloading(true);
    setError(null);
    try {
      setSnapshot(await pluginsApi.reload());
    } catch (reloadError) {
      setError(errorMessage(reloadError));
    } finally {
      setReloading(false);
    }
  }

  async function updateEnabled(
    pluginId: string,
    enabled: boolean,
  ): Promise<boolean> {
    setBusyId(pluginId);
    setError(null);
    try {
      setSnapshot(await pluginsApi.setEnabled(pluginId, enabled));
      return true;
    } catch (updateError) {
      setError(errorMessage(updateError));
      return false;
    } finally {
      setBusyId(null);
    }
  }

  function handleToggle(plugin: PluginInfo) {
    if (plugin.status === "enabled") {
      void updateEnabled(plugin.id, false);
    } else {
      setPendingPlugin(plugin);
    }
  }

  async function handleConfirmEnable() {
    if (!pendingPlugin) return;
    const enabled = await updateEnabled(pendingPlugin.id, true);
    if (enabled) setPendingPlugin(null);
  }

  const plugins = snapshot?.plugins ?? [];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-semibold">Plugins folder</p>
          <p className="mt-1 break-all text-sm text-muted-foreground">
            {snapshot?.pluginsDir ?? "Loading..."}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Copy a plugin folder (manifest.json + built index.js) here, then
            press Reload.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={reloading}
          onClick={() => void handleReload()}
        >
          {reloading ? "Reloading..." : "Reload"}
        </Button>
      </div>

      {error && (
        <p role="alert" className="break-words text-sm text-destructive">
          {error}
        </p>
      )}

      {!snapshot ? (
        <p className="text-sm text-muted-foreground">Loading plugins...</p>
      ) : plugins.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border p-4 text-sm text-muted-foreground">
          No plugins found.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {plugins.map((plugin) => (
            <PluginRow
              key={plugin.id}
              plugin={plugin}
              busy={busyId === plugin.id}
              onToggle={handleToggle}
            />
          ))}
        </ul>
      )}

      <Dialog
        open={pendingPlugin !== null}
        onOpenChange={(open) => {
          if (!open) setPendingPlugin(null);
        }}
      >
        <DialogContent>
          {pendingPlugin && (
            <>
              <DialogTitle>Enable {pendingPlugin.name}?</DialogTitle>
              <DialogDescription>
                Plugins are not sandboxed. Plugin code runs with full Node.js
                access and can read and write files and use the network on your
                computer, even if it declares no matching permission.
              </DialogDescription>

              <div className="mt-4 flex flex-col gap-2 text-sm">
                <p className="font-semibold">Requested Tempus permissions</p>
                {pendingPlugin.capabilities.length === 0 ? (
                  <p className="text-muted-foreground">
                    This plugin declares no Tempus data permissions.
                  </p>
                ) : (
                  <ul className="flex list-disc flex-col gap-1.5 pl-5">
                    {pendingPlugin.capabilities.map((capability) => (
                      <li key={capability}>
                        <span className="font-medium">
                          {PLUGIN_CAPABILITY_INFO[capability].title}
                        </span>
                        {" - "}
                        <span className="text-muted-foreground">
                          {PLUGIN_CAPABILITY_INFO[capability].description}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {pendingPlugin.status === "needs-confirmation" && (
                <p className="mt-4 text-sm text-yellow-400">
                  The plugin was disabled because its code or permissions
                  changed. Enabling confirms the current version.
                </p>
              )}

              <div className="mt-5 flex justify-end gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPendingPlugin(null)}
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  disabled={busyId === pendingPlugin.id}
                  onClick={() => void handleConfirmEnable()}
                >
                  {busyId === pendingPlugin.id
                    ? "Enabling..."
                    : pendingPlugin.status === "needs-confirmation"
                      ? "Confirm and enable"
                      : "Enable plugin"}
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
