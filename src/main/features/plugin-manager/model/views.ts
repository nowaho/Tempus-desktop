import type { PluginManifest } from "shared/plugins/types";

export interface PluginViewSnapshot {
  pluginId: string;
  viewId: string;
  slot: string;
  title?: string;
  block: Record<string, unknown>;
}

const viewsByPlugin = new Map<string, Map<string, PluginViewSnapshot>>();

function asParams(params: unknown): Record<string, unknown> {
  if (params === null || typeof params !== "object" || Array.isArray(params)) {
    throw new Error("RPC params must be an object");
  }
  return params as Record<string, unknown>;
}

/**
 * Store the latest snapshot of a declared plugin view. The full block schema
 * and IPC delivery to renderer windows arrive with the view registry stage;
 * this keeps validation and lifecycle cleanup in main from the start.
 */
export function updatePluginView(
  manifest: PluginManifest,
  params: unknown,
): { ok: true } {
  const input = asParams(params);
  const viewId = input.viewId;
  if (typeof viewId !== "string" || viewId.length === 0) {
    throw new Error("View id must be a non-empty string");
  }

  const declaration = manifest.contributes.views.find(
    (view) => view.id === viewId,
  );
  if (!declaration) {
    throw new Error(
      `View "${viewId}" is not declared in the plugin manifest`,
    );
  }

  const block = input.block;
  if (
    block === null ||
    typeof block !== "object" ||
    Array.isArray(block) ||
    typeof (block as Record<string, unknown>).type !== "string"
  ) {
    throw new Error(`View "${viewId}" must receive a UI block object`);
  }

  let pluginViews = viewsByPlugin.get(manifest.id);
  if (!pluginViews) {
    pluginViews = new Map();
    viewsByPlugin.set(manifest.id, pluginViews);
  }

  pluginViews.set(viewId, {
    pluginId: manifest.id,
    viewId,
    slot: declaration.slot,
    ...(declaration.title !== undefined ? { title: declaration.title } : {}),
    block: block as Record<string, unknown>,
  });

  return { ok: true };
}

/** Remove every view snapshot produced by a plugin. */
export function clearPluginViews(pluginId: string): void {
  viewsByPlugin.delete(pluginId);
}

/** Current view snapshots, grouped by plugin. */
export function listPluginViews(): PluginViewSnapshot[] {
  const result: PluginViewSnapshot[] = [];
  for (const pluginViews of viewsByPlugin.values()) {
    result.push(...pluginViews.values());
  }
  return result;
}
