import { z } from "zod";
import { paletteSchema } from "shared/theme/palette";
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

const pageIdSchema = z
  .string()
  .min(1)
  .max(200)
  .regex(
    /^[A-Za-z0-9][A-Za-z0-9_-]*$/,
    "must use letters, digits, dashes, and underscores",
  );

const pageSchema = z.object({
  id: pageIdSchema,
  title: z.string().min(1),
  icon: z.string().min(1).max(100).optional(),
  sidebar: z.boolean().optional(),
});

const commandSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
});

const mcpToolNameSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(
    /^[A-Za-z0-9][A-Za-z0-9_-]*$/,
    "must use letters, digits, dashes, and underscores",
  );

const mcpToolSchema = z
  .object({
    name: mcpToolNameSchema,
    description: z.string().min(1).max(2000),
    inputSchema: z.record(z.string(), z.unknown()).optional(),
  })
  .superRefine((tool, ctx) => {
    if (
      tool.inputSchema !== undefined &&
      tool.inputSchema.type !== undefined &&
      tool.inputSchema.type !== "object"
    ) {
      ctx.addIssue({
        code: "custom",
        message: 'inputSchema root type must be "object"',
        path: ["inputSchema", "type"],
      });
    }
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

const themeSchema = z.strictObject({
  id: pluginIdSchema,
  title: z.string().trim().min(1).max(100),
  colors: paletteSchema,
  editable: z.boolean().default(true),
});

const iconFields = {
  id: pageIdSchema,
  title: z.string().trim().min(1).max(80),
};

const activityIconSchema = z.union([
  z.strictObject({
    ...iconFields,
    path: z.string().max(8192).regex(/^[Mm][MmLlHhVvCcSsQqTtAaZz0-9eE+.,\s-]+$/),
  }),
  z.strictObject({
    ...iconFields,
    file: z.string().max(128).regex(/^[a-z0-9_-]+\.(png|jpe?g|gif|webp)$/i),
  }),
]);

const contributesSchema = z
  .object({
    activityIcons: z.array(activityIconSchema).max(32).default([]),
    themes: z.array(themeSchema).max(16).default([]),
    views: z.array(viewSchema).default([]),
    pages: z.array(pageSchema).default([]),
    commands: z.array(commandSchema).default([]),
    settings: z.array(settingSchema).default([]),
    mcpTools: z.array(mcpToolSchema).default([]),
  })
  .default({
    activityIcons: [],
    themes: [],
    views: [],
    pages: [],
    commands: [],
    settings: [],
    mcpTools: [],
  });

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
      manifest.contributes.activityIcons.map((icon) => icon.id),
      ["contributes", "activityIcons"],
      "activity icon",
    );
    checkUnique(
      manifest.contributes.themes.map((theme) => theme.id),
      ["contributes", "themes"],
      "theme",
    );
    checkUnique(
      manifest.contributes.views.map((view) => view.id),
      ["contributes", "views"],
      "view",
    );
    checkUnique(
      manifest.contributes.pages.map((page) => page.id),
      ["contributes", "pages"],
      "page",
    );
    const viewIds = new Set(manifest.contributes.views.map((view) => view.id));
    manifest.contributes.pages.forEach((page, index) => {
      if (viewIds.has(page.id)) {
        ctx.addIssue({
          code: "custom",
          message: `page id "${page.id}" is also used by a view`,
          path: ["contributes", "pages", index, "id"],
        });
      }
    });
    checkUnique(
      manifest.contributes.commands.map((command) => command.id),
      ["contributes", "commands"],
      "command",
    );
    checkUnique(
      manifest.contributes.mcpTools.map((tool) => tool.name),
      ["contributes", "mcpTools"],
      "MCP tool",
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
