import type { Session } from "@/entities/Session";

export const unassignedId = "__no_activity__";
export type Selection = readonly string[] | null;

export function filterActivities(items: Session[], ids: Selection) {
  if (ids === null) return items;
  const selected = new Set(ids);
  return items.filter((s) => selected.has(s.activity?.id ?? unassignedId));
}

export function filterSessions(items: Session[], ids: Selection) {
  if (ids === null) return items;
  const selected = new Set(ids);
  return items.filter((s) => selected.has(s.id));
}
