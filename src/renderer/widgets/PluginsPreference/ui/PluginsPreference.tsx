import { usePluginsPreference } from "../model/usePluginsPreference";
import { PluginEnableDialog } from "./PluginEnableDialog";
import { PluginRow } from "./PluginRow";
import { PluginsFolderHeader } from "./PluginsFolderHeader";

export function PluginsPreference() {
  const {
    plugins,
    hasSnapshot,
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
  } = usePluginsPreference();

  return (
    <div className="flex flex-col gap-4">
      <PluginsFolderHeader
        openingFolder={openingFolder}
        reloading={reloading}
        reloadSpin={reloadSpin}
        onOpenFolder={() => void openFolder()}
        onReload={() => void reload()}
      />

      {error && (
        <p role="alert" className="break-words text-sm text-destructive">
          {error}
        </p>
      )}

      {!hasSnapshot ? (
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
              busy={busy?.id === plugin.id}
              onToggle={toggle}
              onRestart={(item) => void restart(item)}
              onSnapshot={setSnapshot}
            />
          ))}
        </ul>
      )}

      <PluginEnableDialog
        plugin={pendingPlugin}
        busy={busy?.id === pendingPlugin?.id}
        onCancel={clearPendingPlugin}
        onConfirm={() => void confirmEnable()}
      />
    </div>
  );
}
