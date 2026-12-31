import { z } from "zod/mini";
import { paletteSchema } from "shared/theme/palette";
import { preferenceGroup } from "./preferenceGroup";

// A malformed override should only affect its own theme.
const overrides = z.record(z.string(), z.catch(z.partial(paletteSchema), {}));

export const appearanceSchema = preferenceGroup({
  themeId: z.catch(z.string().check(z.minLength(1)), "default"),
  overrides: z.catch(overrides, {}),
});
