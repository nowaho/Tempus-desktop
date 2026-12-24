import { z } from "zod";
import { PLUGIN_CHANNELS } from "shared/ipc/plugins";
import type { PluginManifest } from "shared/plugins/types";
import type {
  PluginContributions,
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

const viewsByPlugin = new Map<string, Map<string, PluginViewSnapshot>>();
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

/** Current snapshots and their registry revision for new renderer windows. */
export function getPluginContributions(): PluginContributions {
  return { revision, views: listPluginViews() };
}

function publishPluginContributions(): void {
  revision += 1;
  publish(PLUGIN_CHANNELS.viewChanged, getPluginContributions());
}

/**
 * Validate and store the latest snapshot of a view declared in the manifest,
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

  const declaration = manifest.contributes.views.find(
    (view) => view.id === viewId,
  );
  if (!declaration) {
    throw new Error(
      `View "${viewId}" is not declared in the plugin manifest`,
    );
  }

  const parsed = uiBlockSchema.safeParse(input.block);
  if (!parsed.success) {
    throw new Error(
      `Invalid UI block for view "${viewId}": ${formatZodError(parsed.error)}`,
    );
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
    block: parsed.data,
  });

  publishPluginContributions();
  return { ok: true };
}

/** Remove every view snapshot produced by a plugin and notify windows. */
export function clearPluginViews(pluginId: string): void {
  if (!viewsByPlugin.delete(pluginId)) return;
  publishPluginContributions();
}
