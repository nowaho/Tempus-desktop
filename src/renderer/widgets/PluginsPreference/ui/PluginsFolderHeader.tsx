import { RefreshCw } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui";

export function PluginsFolderHeader({
  openingFolder,
  reloading,
  reloadSpin,
  onOpenFolder,
  onReload,
}: {
  openingFolder: boolean;
  reloading: boolean;
  reloadSpin: number;
  onOpenFolder: () => void;
  onReload: () => void;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="text-sm font-semibold">Plugins folder</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Copy a plugin folder (manifest.json + built index.js) here, then press
          Reload.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={openingFolder}
          onClick={onOpenFolder}
        >
          {openingFolder ? "Opening..." : "Open folder"}
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="size-10 px-0"
          aria-label="Reload plugins"
          title="Reload plugins"
          disabled={reloading}
          onClick={onReload}
        >
          <RefreshCw
            key={reloadSpin}
            className={cn(
              "size-4",
              reloadSpin > 0 && "animate-[spin_600ms_ease-in-out_1]",
            )}
          />
        </Button>
      </div>
    </div>
  );
}
