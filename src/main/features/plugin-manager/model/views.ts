import { z } from "zod";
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

const finiteNumber = z
  .number()
  .refine(Number.isFinite, { message: "must be a finite number" });
const positiveNumber = finiteNumber.refine((value) => value > 0, {
  message: "must be greater than 0",
});

const formOptionSchema = z.strictObject({
  label: z.string().max(500),
  value: z.string().max(500),
});

const formFieldSchema = z.strictObject({
  name: z.string().min(1).max(200),
  label: z.string().max(500),
  type: z.enum(["text", "number", "boolean", "select"]),
  options: z.array(formOptionSchema).max(100).optional(),
  placeholder: z.string().max(500).optional(),
  required: z.boolean().optional(),
});

const tableColumnSchema = z.strictObject({
  key: z.string().min(1).max(200),
  label: z.string().max(500),
});

const listItemSchema = z.strictObject({
  id: z.string().max(200).optional(),
  label: z.string().max(1000),
  description: z.string().max(2000).optional(),
  value: z.union([z.string().max(1000), finiteNumber]).optional(),
});

const chartPointSchema = z.strictObject({
  label: z.string().max(500),
  value: finiteNumber,
});

const uiBlockSchema: z.ZodType<PluginUiBlock> = z.lazy(() =>
  z.discriminatedUnion("type", [
    z.strictObject({
      type: z.literal("stat"),
      label: z.string().min(1).max(500),
      value: z.union([z.string().max(1000), finiteNumber]),
      hint: z.string().max(1000).optional(),
      icon: z.string().min(1).max(100).optional(),
    }),
    z.strictObject({
      type: z.literal("text"),
      text: z.string().max(10_000),
      variant: z.enum(["body", "muted", "heading"]).optional(),
    }),
    z.strictObject({
      type: z.literal("list"),
      items: z.array(listItemSchema).max(500),
      emptyText: z.string().max(1000).optional(),
    }),
    z.strictObject({
      type: z.literal("table"),
      columns: z.array(tableColumnSchema).max(100),
      rows: z.array(z.record(z.string(), z.unknown())).max(500),
      emptyText: z.string().max(1000).optional(),
    }),
    z.strictObject({
      type: z.literal("progress"),
      label: z.string().max(1000),
      value: finiteNumber,
      max: positiveNumber.optional(),
      hint: z.string().max(1000).optional(),
    }),
    z.strictObject({
      type: z.literal("chart"),
      data: z.array(chartPointSchema).max(500),
      kind: z.enum(["line", "bar"]).optional(),
      label: z.string().max(500).optional(),
    }),
    z.strictObject({
      type: z.literal("form"),
      action: z.string().min(1).max(200),
      fields: z.array(formFieldSchema).max(50),
      submitLabel: z.string().max(500).optional(),
    }),
    z.strictObject({
      type: z.literal("button"),
      label: z.string().min(1).max(500),
      action: z.string().min(1).max(200),
      variant: z.enum(["default", "outline", "ghost", "destructive"]).optional(),
      disabled: z.boolean().optional(),
      payload: z.unknown().optional(),
    }),
    z.strictObject({
      type: z.literal("stack"),
      direction: z.enum(["row", "column"]).optional(),
      gap: z.enum(["sm", "md", "lg"]).optional(),
      children: z.array(uiBlockSchema).max(50),
    }),
  ]),
);

/** Snapshots for declared views (slots such as `overview.widget`). */
const viewsByPlugin = new Map<string, Map<string, PluginViewSnapshot>>();
/** Latest content block sent for a declared page. */
const pageBlocksByPlugin = new Map<string, Map<string, PluginUiBlock>>();
/** Manifests of plugins that finished `activate` and are currently active. */
const activePlugins = new Map<string, PluginManifest>();
/** Declared commands whose handlers were registered by an active plugin. */
const handledCommandsByPlugin = new Map<string, Set<string>>();
let revision = 0;

function asParams(params: unknown): Record<string, unknown> {
  if (params === null || typeof params !== "object" || Array.isArray(params)) {
    throw new Error("RPC params must be an object");
  }
  return params as Record<string, unknown>;
}

function formatZodError(error: z.ZodError): string {
  return error.issues
    .map((issue) => {
      const path =
        issue.path.length > 0 ? issue.path.join(".") : "view block";
      return `${path}: ${issue.message}`;
    })
    .join("; ");
}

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
    views: listPluginViews(),
    pages: listActivePages(),
    commands: listActiveCommands(),
  };
}

function publishPluginContributions(): void {
  revision += 1;
  publish(PLUGIN_CHANNELS.viewChanged, getPluginContributions());
}

/** Mark a plugin's declared pages as available in windows. */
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
 * Remove every contribution produced by a plugin (views, pages, commands) and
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
