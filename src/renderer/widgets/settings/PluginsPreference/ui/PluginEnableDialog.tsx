import type { PluginInfo } from "shared/plugins/types";
import { PLUGIN_CAPABILITY_INFO } from "shared/plugins/types";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  ServiceText,
} from "@/shared/ui";

export function PluginEnableDialog({
  plugin,
  busy,
  onCancel,
  onConfirm,
}: {
  plugin: PluginInfo | null;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const needsConfirmation = plugin?.status === "needs-confirmation";

  return (
    <Dialog
      open={plugin !== null}
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
    >
      <DialogContent>
        {plugin && (
          <>
            <DialogTitle>Enable {plugin.name}?</DialogTitle>
            <DialogDescription>
              Plugins are not sandboxed. Plugin code runs with full Node.js
              access and can read and write files and use the network on your
              computer, even if it declares no matching permission.
            </DialogDescription>

            <div className="mt-4 flex flex-col gap-2 text-sm">
              <p className="font-semibold">Requested Tempus permissions</p>
              {plugin.capabilities.length === 0 ? (
                <p className="text-muted-foreground">
                  This plugin declares no Tempus data permissions.
                </p>
              ) : (
                <ul className="flex list-disc flex-col gap-1.5 pl-5">
                  {plugin.capabilities.map((capability) => (
                    <li key={capability}>
                      <span className="font-medium">
                        {PLUGIN_CAPABILITY_INFO[capability].title}
                      </span>
                      {" - "}
                      <span className="text-muted-foreground">
                        {PLUGIN_CAPABILITY_INFO[capability].description}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {needsConfirmation && (
              <ServiceText variant="warning" className="mt-4">
                The plugin was disabled because its code or permissions changed.
                Enabling confirms the current version.
              </ServiceText>
            )}

            <div className="mt-5 flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={onCancel}>
                Cancel
              </Button>
              <Button size="sm" disabled={busy} onClick={onConfirm} variant="destructive">
                {busy
                  ? "Enabling..."
                  : needsConfirmation
                    ? "Confirm and enable"
                    : "Enable plugin"}
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
