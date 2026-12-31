import { ServiceText } from "@/shared/ui";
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
      <ServiceText variant="warning">
        <strong>Plugins run with the same access as Tempus.</strong> They can
        read and change files, run programs, and send data over the internet.
        Build your own plugins with the Tempus SDK and plugin documentation,
        or install only open-source plugins from authors you trust.
      </ServiceText>
      <PluginsFolderHeader
        openingFolder={openingFolder}
        reloading={reloading}
        reloadSpin={reloadSpin}
        onOpenFolder={() => void openFolder()}
        onReload={() => void reload()}
      />

      {error && (
        <ServiceText variant="destructive" role="alert">
          {error}
        </ServiceText>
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
