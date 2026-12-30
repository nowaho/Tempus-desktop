import { z } from "zod/mini";
import { paletteSchema } from "shared/theme/palette";

const selection = z.discriminatedUnion("themeId", [
  z.object({ themeId: z.literal("default"), custom: z.nullable(paletteSchema) }),
  z.object({ themeId: z.literal("custom"), custom: paletteSchema }),
]);

// The active theme and its palette must form a valid selection together.
export const appearanceSchema = z.catch(selection, { themeId: "default", custom: null });
