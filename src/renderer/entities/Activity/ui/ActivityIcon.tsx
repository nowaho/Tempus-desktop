import { useState } from "react";
import {
  resolveActivityIcon,
  isPluginIcon,
  fallbackActivityIcon,
} from "../resolveActivityIcon";
import type { ActivityIconName } from "shared/types";
import { Icon } from "@/shared/ui";
import { usePluginActivityIcons } from "@/widgets/PluginViews/model/usePluginContributions";

export function iconKey(icon: {
  pluginId: string;
  id: string;
}): ActivityIconName {
  return `plugin:${icon.pluginId}:${icon.id}`;
}

type Props = { name: ActivityIconName; size?: number };

export function ActivityIcon({ name, size = 24 }: Props) {
  const resolved = resolveActivityIcon(name);
  if (!isPluginIcon(resolved)) return <Icon name={resolved} width={size} />;
  return <PluginIcon name={resolved} size={size} />;
}

function PluginIcon({ name, size }: Required<Props>) {
  const icons = usePluginActivityIcons();
  const icon = icons.find((item) => iconKey(item) === name);
  const [failed, setFailed] = useState<string>();
  if (!icon || ("image" in icon && failed === icon.image))
    return <Icon name={fallbackActivityIcon} width={size} />;

  if ("path" in icon)
    return (
      <svg
        role="img"
        aria-label={icon.title}
        width={size}
        height={size}
        className="shrink-0"
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <path d={icon.path} />
      </svg>
    );

  return (
    <img
      alt={icon.title}
      src={icon.image}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className="shrink-0 object-contain"
      onError={() => setFailed(icon.image)}
    />
  );
}
