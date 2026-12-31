import { PLUGIN_CHANNELS } from "shared/ipc/plugins";
import type { PluginManifest } from "shared/plugins/types";
import type {
  PluginCommandSnapshot,
  PluginContributions,
  PluginPageSnapshot,
  PluginUiBlock,
  PluginViewSnapshot,
} from "shared/plugins/ui";
import { publish } from "#/shared/db/change-emitter";
import {
  asParams,
  formatZodError,
  uiBlockSchema,
} from "./ui-schema";

/** Snapshots for declared views (slots such as `overview.widget`). */
const viewsByPlugin = new Map<string, Map<string, PluginViewSnapshot>>();
/** Latest content block sent for a declared page. */
const pageBlocksByPlugin = new Map<string, Map<string, PluginUiBlock>>();
/** Manifests of plugins that finished `activate` and are currently active. */
const activePlugins = new Map<string, PluginManifest>();
/** Declared commands whose handlers were registered by an active plugin. */
const handledCommandsByPlugin = new Map<string, Set<string>>();
let revision = 0;

/** Current view snapshots, grouped by plugin. */
export function listPluginViews(): PluginViewSnapshot[] {
  const result: PluginViewSnapshot[] = [];
  for (const pluginViews of viewsByPlugin.values()) {
    result.push(...pluginViews.values());
  }
  return result;
}

/** Manifests of plugins that finished `activate` and are currently active. */
export function listActivePluginManifests(): PluginManifest[] {
  return [...activePlugins.values()];
}

/** Whether a plugin finished `activate` and has not been cleaned up yet. */
export function isPluginActive(pluginId: string): boolean {
  return activePlugins.has(pluginId);
}

/** Declared pages of active plugins with their latest content blocks. */
export function listActivePages(): PluginPageSnapshot[] {
  const pages: PluginPageSnapshot[] = [];
  for (const manifest of activePlugins.values()) {
    const blocks = pageBlocksByPlugin.get(manifest.id);
    for (const page of manifest.contributes.pages) {
      pages.push({
        pluginId: manifest.id,
        pageId: page.id,
        title: page.title,
        ...(page.icon !== undefined ? { icon: page.icon } : {}),
        sidebar: page.sidebar !== false,
        block: blocks?.get(page.id) ?? null,
      });
    }
  }
  return pages;
}

function listActiveCommands(): PluginCommandSnapshot[] {
  const commands: PluginCommandSnapshot[] = [];
  for (const manifest of activePlugins.values()) {
    const handled = handledCommandsByPlugin.get(manifest.id);
    if (!handled) continue;
    for (const command of manifest.contributes.commands) {
      if (handled.has(command.id)) {
        commands.push({
          pluginId: manifest.id,
          commandId: command.id,
          title: command.title,
        });
      }
    }
  }
  return commands;
}

/** Current contributions and their registry revision for new renderer windows. */
export function getPluginContributions(): PluginContributions {
  return {
    revision,
    activityIcons: listActivePluginManifests().flatMap(({ id, contributes }) =>
      contributes.activityIcons.map((icon) => ({ ...icon, pluginId: id })),
    ),
    themes: listActivePluginManifests().flatMap(({ id, contributes }) =>
      contributes.themes.map((theme) => ({ ...theme, pluginId: id })),
    ),
    views: listPluginViews(),
    pages: listActivePages(),
    commands: listActiveCommands(),
  };
}

function publishPluginContributions(): void {
  revision += 1;
  publish(PLUGIN_CHANNELS.viewChanged, getPluginContributions());
}

/** Make the plugin's pages and themes available in windows. */
export function activatePluginUi(manifest: PluginManifest): void {
  activePlugins.set(manifest.id, manifest);
  publishPluginContributions();
}

/** Expose a handled command in the palette while the plugin is active. */
export function registerPluginCommand(
  pluginId: string,
  commandId: string,
): void {
  let handled = handledCommandsByPlugin.get(pluginId);
  if (!handled) {
    handled = new Set();
    handledCommandsByPlugin.set(pluginId, handled);
  }
  const changed = !handled.has(commandId);
  handled.add(commandId);
  if (changed && activePlugins.has(pluginId)) {
    publishPluginContributions();
  }
}

/**
 * Validate and store the latest snapshot of a view declared in the manifest
 * (or the content block of a declared page when `viewId` matches a page id),
 * then broadcast the new contributions to every subscribed renderer window.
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

  const viewDeclaration = manifest.contributes.views.find(
    (view) => view.id === viewId,
  );
  const pageDeclaration = viewDeclaration
    ? undefined
    : manifest.contributes.pages.find((page) => page.id === viewId);

  if (!viewDeclaration && !pageDeclaration) {
    throw new Error(
      `View or page "${viewId}" is not declared in the plugin manifest`,
    );
  }

  const parsed = uiBlockSchema.safeParse(input.block);
  if (!parsed.success) {
    const kind = viewDeclaration ? "view" : "page";
    throw new Error(
      `Invalid UI block for ${kind} "${viewId}": ${formatZodError(parsed.error)}`,
    );
  }

  if (pageDeclaration) {
    let blocks = pageBlocksByPlugin.get(manifest.id);
    if (!blocks) {
      blocks = new Map();
      pageBlocksByPlugin.set(manifest.id, blocks);
    }
    blocks.set(viewId, parsed.data);
    publishPluginContributions();
    return { ok: true };
  }

  if (!viewDeclaration) {
    throw new Error(`View "${viewId}" is not declared in the plugin manifest`);
  }

  let pluginViews = viewsByPlugin.get(manifest.id);
  if (!pluginViews) {
    pluginViews = new Map();
    viewsByPlugin.set(manifest.id, pluginViews);
  }

  pluginViews.set(viewId, {
    pluginId: manifest.id,
    viewId,
    slot: viewDeclaration.slot,
    ...(viewDeclaration.title !== undefined
      ? { title: viewDeclaration.title }
      : {}),
    block: parsed.data,
  });

  publishPluginContributions();
  return { ok: true };
}

/**
 * Remove every contribution produced by a plugin and
 * notify windows when something was actually registered.
 */
export function clearPluginUi(pluginId: string): void {
  const removedView = viewsByPlugin.delete(pluginId);
  const removedBlocks = pageBlocksByPlugin.delete(pluginId);
  const removedActive = activePlugins.delete(pluginId);
  const removedCommands = handledCommandsByPlugin.delete(pluginId);
  if (
    removedView ||
    removedBlocks ||
    removedActive ||
    removedCommands
  ) {
    publishPluginContributions();
  }
}
