import { z } from "zod/mini";
import { preferenceGroup } from "./preferenceGroup";

export const sidebarSchema = preferenceGroup({
  compact: z.catch(z.boolean(), false),
});
