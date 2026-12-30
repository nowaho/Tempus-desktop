import { z } from "zod/mini";

// Missing or malformed groups use the defaults declared on their fields.
export function preferenceGroup<Shape extends z.core.$ZodShape>(fields: Shape) {
  const schema = z.object(fields);
  return z.catch(schema, () => schema.parse({}));
}
