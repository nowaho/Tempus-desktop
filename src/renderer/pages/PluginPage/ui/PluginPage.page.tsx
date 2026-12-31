import { ServiceText } from "@/shared/ui";
import { useCallback } from "react";
import { useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { pluginsApi } from "@/shared/ipc/plugins";
import {
  PluginBlockRenderer,
  type PluginActionDispatch,
} from "@/widgets/PluginViews/ui/PluginBlockRenderer";
import { usePluginContributions } from "@/widgets/PluginViews/model/usePluginContributions";

export function PluginPage() {
  const params = useParams<{ pluginId: string; pageId: string }>();
  const { pages, error } = usePluginContributions();
  const pluginId = params.pluginId ?? "";
  const pageId = params.pageId ?? "";
  const page = pages.find(
    (item) => item.pluginId === pluginId && item.pageId === pageId,
  );

  const dispatchAction = useCallback<PluginActionDispatch>(
    (actionId, options) =>
      pluginsApi.dispatchAction({
        pluginId,
        actionId,
        ...options,
      }),
    [pluginId],
  );

  return (
    <motion.main
      className="flex w-full min-w-0 flex-col gap-6 pb-6 text-foreground"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
    >
      <header className="flex min-w-0 flex-wrap items-center justify-between gap-3">
        <h1 className="break-words text-2xl font-bold">
          {page?.title ?? "Plugin page"}
        </h1>
        {pluginId && (
          <span className="rounded-full border border-border px-2 py-0.5 text-[11px] leading-none text-muted-foreground">
            {pluginId}
          </span>
        )}
      </header>

      {error && (
        <ServiceText variant="destructive" role="alert">
          Could not load plugin pages: {error}
        </ServiceText>
      )}

      {!error && !page && (
        <p className="rounded-[24px] border border-dashed border-border p-6 text-sm text-muted-foreground">
          This plugin page is not available. The plugin may be disabled or
          removed.
        </p>
      )}

      {!error && page && !page.block && (
        <p className="rounded-[24px] border border-dashed border-border p-6 text-sm text-muted-foreground">
          This page has no content yet.
        </p>
      )}

      {!error && page?.block && (
        <article className="flex min-w-0 flex-col gap-4 rounded-[24px] border border-border bg-surface p-5 sm:p-6">
          <PluginBlockRenderer
            block={page.block}
            dispatchAction={dispatchAction}
          />
        </article>
      )}
    </motion.main>
  );
}

export const Component = PluginPage;
