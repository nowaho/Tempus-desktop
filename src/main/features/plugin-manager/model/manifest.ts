import { z } from "zod";
import {
  PLUGIN_API_VERSION,
  PLUGIN_CAPABILITIES,
  type PluginSettingValue,
} from "shared/plugins/types";

const pluginIdSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(
    /^[a-z0-9][a-z0-9-]*$/,
    "must use lowercase letters, digits, and dashes",
  );

const mainFileSchema = z
  .string()
  .min(1)
  .regex(/^[A-Za-z0-9._-]+\.js$/, "must be a .js file in the plugin folder")
  .default("index.js");

const capabilitySchema = z.enum(PLUGIN_CAPABILITIES);

const settingValueSchema: z.ZodType<PluginSettingValue> = z.union([
  z.number(),
  z.string(),
  z.boolean(),
]);

const viewSchema = z.object({
  id: z.string().min(1),
  slot: z.string().min(1),
  title: z.string().optional(),
});

const commandSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
});

const settingSchema = z
  .object({
    key: z.string().min(1),
    type: z.enum(["number", "string", "boolean"]),
    label: z.string().min(1),
    description: z.string().optional(),
    default: settingValueSchema.optional(),
  })
  .superRefine((setting, ctx) => {
    if (setting.default === undefined) return;
    const expected =
      setting.type === "number"
        ? "number"
        : setting.type === "boolean"
          ? "boolean"
          : "string";
    if (typeof setting.default !== expected) {
      ctx.addIssue({
        code: "custom",
        message: `default must be a ${expected}`,
        path: ["default"],
      });
    }
  });

const contributesSchema = z
  .object({
    views: z.array(viewSchema).default([]),
    commands: z.array(commandSchema).default([]),
    settings: z.array(settingSchema).default([]),
  })
  .default({ views: [], commands: [], settings: [] });

export const pluginManifestSchema = z
  .object({
    id: pluginIdSchema,
    name: z.string().min(1),
    version: z.string().min(1),
    description: z.string().optional(),
    apiVersion: z.literal(PLUGIN_API_VERSION),
    main: mainFileSchema,
    capabilities: z.array(capabilitySchema).default([]),
    contributes: contributesSchema,
  })
  .superRefine((manifest, ctx) => {
    const checkUnique = (
      ids: readonly string[],
      path: (string | number)[],
      label: string,
    ) => {
      const seen = new Set<string>();
      for (const [index, id] of ids.entries()) {
        if (seen.has(id)) {
          ctx.addIssue({
            code: "custom",
            message: `duplicate ${label} id "${id}"`,
            path: [...path, index, "id"],
          });
        }
        seen.add(id);
      }
    };

    checkUnique(
      manifest.contributes.views.map((view) => view.id),
      ["contributes", "views"],
      "view",
    );
    checkUnique(
      manifest.contributes.commands.map((command) => command.id),
      ["contributes", "commands"],
      "command",
    );
    checkUnique(
      manifest.contributes.settings.map((setting) => setting.key),
      ["contributes", "settings"],
      "setting",
    );
  });

export function parsePluginManifest(raw: unknown) {
  return pluginManifestSchema.parse(raw);
}

export function formatManifestError(error: unknown): string {
  if (error instanceof z.ZodError) {
    return error.issues
      .map((issue) => {
        const path = issue.path.length > 0 ? issue.path.join(".") : "manifest";
        return `${path}: ${issue.message}`;
      })
      .join("; ");
  }
  return error instanceof Error ? error.message : String(error);
}
