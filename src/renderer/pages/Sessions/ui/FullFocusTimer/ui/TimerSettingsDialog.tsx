import { Settings } from "lucide-react";
import { TimerWindowSettings } from "@/widgets/settings/TimerWindowSettings";
import { SessionsPreference } from "@/widgets/settings/SessionsPreference";
import {
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/shared/ui";

export function TimerSettingsDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          aria-label="Timer settings"
          title="Timer settings"
          className="size-12 rounded-xl bg-[var(--background)] text-foreground [&_svg]:size-6"
        >
          <Settings aria-hidden="true" />
        </Button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle className="text-2xl">Timer settings</DialogTitle>
        <div className="mt-3 divide-y divide-border">
          <SessionsPreference />
        </div>
        <section className="mt-4 border-t border-border pt-5">
          <h3 className="text-xl font-semibold">Mini timer</h3>
          <div className="mt-2 divide-y divide-border">
            <TimerWindowSettings />
          </div>
        </section>
      </DialogContent>
    </Dialog>
  );
}
