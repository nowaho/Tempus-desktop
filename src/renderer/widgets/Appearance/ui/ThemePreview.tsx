import type { Palette } from "shared/theme/palette";
import { paletteStyles } from "@/shared/model/theme";

export function ThemePreview({ palette }: { palette: Palette | null }) {
  return (
    <section aria-label="Theme preview" className="theme-preview rounded-xl border border-border bg-page p-4 text-foreground">
      {palette && <style>{paletteStyles(palette, ".theme-preview")}</style>}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface p-4">
        <div>
          <h3 className="font-semibold">Focus session</h3>
          <p className="text-sm text-muted-foreground">25 minutes</p>
        </div>
        <div className="flex gap-2 text-sm font-medium">
          <span className="rounded-lg bg-surface-elevated px-3 py-2">Pause</span>
          <span className="rounded-lg bg-primary px-3 py-2 text-primary-foreground">Start</span>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
        <span className="rounded bg-[var(--no-activity)] px-2 py-1 text-[var(--no-activity-foreground)]">
          No activity
        </span>
        <span className="text-success">Success</span>
        <span className="text-warning">Warning</span>
        <span className="text-danger">Error</span>
        <span className="text-info">Info</span>
      </div>
    </section>
  );
}
