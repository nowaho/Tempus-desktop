import { z } from "zod/mini";
import { preferenceGroup } from "./preferenceGroup";

export const fastStartSchema = preferenceGroup({
  routeToSessions: z.catch(z.boolean(), true),
  fullscreen: z.catch(z.boolean(), false),
});
