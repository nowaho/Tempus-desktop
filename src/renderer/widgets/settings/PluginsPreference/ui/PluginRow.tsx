import type { PluginInfo, PluginsSnapshot } from "shared/plugins/types";
import { PLUGIN_CAPABILITY_INFO } from "shared/plugins/types";
import { cn } from "@/shared/lib/utils";
import { Button, ServiceText } from "@/shared/ui";

import {
  isEnabledStatus,
  statusClass,
  statusLabel,
} from "../model/pluginStatus";
import { PluginSettingControl } from "./PluginSettingControl";

export function PluginRow({
  plugin,
  busy,
  onToggle,
  onRestart,
  onSnapshot,
}: {
  plugin: PluginInfo;
  busy: boolean;
  onToggle: (plugin: PluginInfo) => void;
  onRestart: (plugin: PluginInfo) => void;
  onSnapshot: (snapshot: PluginsSnapshot) => void;
}) {
  const isInvalid = plugin.status === "invalid";
  const enabled = isEnabledStatus(plugin.status);
  const canRestart = plugin.status === "crashed" && plugin.manifest !== null;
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
        {!isInvalid && (
          <div className="flex shrink-0 items-center gap-2">
            {canRestart && (
              <Button
                variant="default"
                size="sm"
                disabled={busy}
                onClick={() => onRestart(plugin)}
              >
                {busy ? "Working..." : "Restart"}
              </Button>
            )}
            <Button
              variant={enabled ? "outline" : "default"}
              size="sm"
              disabled={busy}
              onClick={() => onToggle(plugin)}
            >
              {busy && !canRestart
                ? "Working..."
                : enabled
                  ? "Disable"
                  : enableLabel}
            </Button>
          </div>
        )}
      </div>

      {plugin.status === "invalid" && plugin.error && (
        <ServiceText variant="destructive">{plugin.error}</ServiceText>
      )}
      {plugin.status === "crashed" && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-3">
          <p className="text-xs font-semibold text-destructive">Crash log</p>
          <p className="mt-1 break-words font-mono text-xs text-destructive">
            {plugin.error ?? "Plugin process exited unexpectedly"}
          </p>
        </div>
      )}
      {plugin.logs.length > 0 && (
        <details
          open={plugin.status === "crashed"}
          className="rounded-xl border border-border bg-background/40 p-3"
        >
          <summary className="cursor-pointer text-xs font-semibold text-muted-foreground">
            Plugin log ({plugin.logs.length})
          </summary>
          <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap break-words font-mono text-xs text-muted-foreground">
            {plugin.logs.slice(-50).join("\n")}
          </pre>
        </details>
      )}
      {plugin.status === "needs-confirmation" && (
        <ServiceText variant="warning">
          The plugin code or its permissions changed. Confirm the new
          permissions to enable it again.
        </ServiceText>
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

      {plugin.manifest && plugin.manifest.contributes.settings.length > 0 && (
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-background/40 p-3">
          <p className="text-xs font-semibold text-muted-foreground">
            Settings
          </p>
          {plugin.manifest.contributes.settings.map((setting) => (
            <PluginSettingControl
              key={`${setting.key}:${String(plugin.settings[setting.key] ?? "")}`}
              pluginId={plugin.id}
              setting={setting}
              value={plugin.settings[setting.key]}
              onSaved={onSnapshot}
            />
          ))}
        </div>
      )}

      {plugin.manifest && (
        <p className="text-xs text-muted-foreground">
          {plugin.id} · {plugin.manifest.contributes.views.length} views ·{" "}
          {plugin.manifest.contributes.pages.length} pages ·{" "}
          {plugin.manifest.contributes.themes.length} themes ·{" "}
          {plugin.manifest.contributes.commands.length} commands ·{" "}
          {plugin.manifest.contributes.mcpTools.length} MCP tools ·{" "}
          {plugin.manifest.contributes.settings.length} settings
        </p>
      )}
      <p className="break-all text-xs text-muted-foreground">{plugin.dir}</p>
    </li>
  );
}
