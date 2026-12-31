import { ServiceText } from "@/shared/ui";
import { useCallback } from "react";
import type { PluginViewSnapshot } from "shared/plugins/ui";
import { pluginsApi } from "@/shared/ipc/plugins";
import { cn } from "@/shared/lib/utils";
import { usePluginContributions } from "../model/usePluginContributions";
import {
  PluginBlockRenderer,
  type PluginActionDispatch,
} from "./PluginBlockRenderer";

function PluginViewCard({ view }: { view: PluginViewSnapshot }) {
  const dispatchAction = useCallback<PluginActionDispatch>(
    (actionId, options) =>
      pluginsApi.dispatchAction({
        pluginId: view.pluginId,
        actionId,
        ...options,
      }),
    [view.pluginId],
  );

  return (
    <article className="flex min-w-0 flex-col gap-4 rounded-[24px] border border-border bg-surface p-5 sm:p-6">
      <header className="flex min-w-0 items-center justify-between gap-3">
        <h2 className="truncate text-sm text-[var(--foreground-secondary)]">
          {view.title ?? view.viewId}
        </h2>
        <span className="shrink-0 rounded-full border border-border px-2 py-0.5 text-[11px] leading-none text-muted-foreground">
          {view.pluginId}
        </span>
      </header>
      <PluginBlockRenderer
        block={view.block}
        dispatchAction={dispatchAction}
      />
    </article>
  );
}

/**
 * Render every plugin view snapshot declared for a manifest slot. Views are
 * plain declarative blocks; no plugin code runs in the renderer.
 */
export function PluginViewSlot({
  slot,
  className,
}: {
  slot: string;
  className?: string;
}) {
  const { views, error } = usePluginContributions();
  const slotViews = views.filter((view) => view.slot === slot);

  if (error) {
    return (
      <ServiceText variant="destructive" role="alert">
        Could not load plugin widgets: {error}
      </ServiceText>
    );
  }

  if (slotViews.length === 0) return null;

  return (
    <section
      aria-label="Plugin widgets"
      className={cn(
        "grid w-full grid-cols-1 gap-6 min-[1400px]:grid-cols-2",
        className,
      )}
    >
      {slotViews.map((view) => (
        <PluginViewCard
          key={`${view.pluginId}:${view.viewId}`}
          view={view}
        />
      ))}
    </section>
  );
}
