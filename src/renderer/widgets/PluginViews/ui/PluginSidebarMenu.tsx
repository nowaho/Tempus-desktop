import { ICONS, type IconName } from "@/shared/model/icons";
import { pluginPagePath } from "@/shared/model/routes";
import { usePluginContributions } from "@/widgets/PluginViews/model/usePluginContributions";
import { MenuList } from "@/widgets/SidebarMenu/ui/MenuList";

function isIconName(value: string): value is IconName {
  return Object.prototype.hasOwnProperty.call(ICONS, value);
}

/**
 * Navigation items for pages declared by active plugins. Rendered inside the
 * existing sidebar so plugin pages feel like first-class destinations.
 */
export function PluginSidebarMenu({ compact = false }: { compact?: boolean }) {
  const { pages } = usePluginContributions();
  const sidebarPages = pages.filter((page) => page.sidebar);

  if (sidebarPages.length === 0) return null;

  return (
    <MenuList
      title="Plugins"
      compact={compact}
      MenuItemList={sidebarPages.map((page) => ({
        type: "nav",
        path: pluginPagePath(page.pluginId, page.pageId),
        label: page.title,
        iconName:
          page.icon !== undefined && isIconName(page.icon)
            ? page.icon
            : "Plugin",
      }))}
    />
  );
}
