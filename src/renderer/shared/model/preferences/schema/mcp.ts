import { z } from "zod/mini";
import { preferenceGroup } from "./preferenceGroup";

export const mcpSchema = preferenceGroup({
  backgroundMcp: z.catch(z.boolean(), false),
});
