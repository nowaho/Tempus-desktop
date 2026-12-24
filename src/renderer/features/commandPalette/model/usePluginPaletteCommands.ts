import { PuzzleIcon } from "lucide-react";
import { pluginsApi } from "@/shared/ipc/plugins";
import { showNotification } from "@/shared/model/notification";
import { usePluginContributions } from "@/widgets/PluginViews/model/usePluginContributions";
import type { PaletteSection } from "./types";

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** Palette section listing commands registered by active plugins. */
export function usePluginPaletteCommands(): PaletteSection | null {
  const { commands } = usePluginContributions();

  if (commands.length === 0) return null;

  return {
    id: "plugins",
    title: "Plugins",
    items: commands.map((command) => ({
      id: `plugin-${command.pluginId}-${command.commandId}`,
      title: command.title,
      icon: PuzzleIcon,
      keywords: ["plugin", command.pluginId, command.commandId],
      meta: command.pluginId,
      run: () => {
        void pluginsApi
          .executeCommand(command.pluginId, command.commandId)
          .catch((error: unknown) => {
            showNotification({
              title: "Plugin command failed",
              message: errorMessage(error),
              type: "error",
            });
          });
      },
    })),
  };
}
