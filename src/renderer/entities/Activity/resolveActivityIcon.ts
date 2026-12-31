import { ICONS, type ActivityIconName, type IconName } from "shared/types";

export const fallbackActivityIcon = "Activities";

export function isPluginIcon(
  value: unknown,
): value is `plugin:${string}:${string}` {
  return (
    typeof value === "string" &&
    /^plugin:[a-z0-9][a-z0-9-]{0,63}:[A-Za-z0-9][A-Za-z0-9_-]{0,199}$/.test(
      value,
    )
  );
}

export function resolveActivityIcon(value: unknown): ActivityIconName {
  if (typeof value !== "string") return fallbackActivityIcon;
  if (isPluginIcon(value)) return value;
  if (Object.prototype.hasOwnProperty.call(ICONS, value))
    return value as IconName;
  return fallbackActivityIcon;
}
