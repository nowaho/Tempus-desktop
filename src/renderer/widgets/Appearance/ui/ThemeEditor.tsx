import { LockKeyhole } from "lucide-react";
import { Button, ColorPicker } from "@/shared/ui";
import { colorFields, colorGroups, type ThemeEditorProps } from "../model";
import { ThemePreview } from "./ThemePreview";

export function ThemeEditor({
  theme, draft, preview, changes, valid, canSave, canReset, changeColor, save, reset,
}: ThemeEditorProps) {
  return (
    <div className="@container space-y-5">
      {!theme.editable && (
        <p role="status" className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm text-warning">
          <LockKeyhole aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>
            <strong>{theme.title} is read-only.</strong> Choose My theme to customize colors.
          </span>
        </p>
      )}
      <ThemePreview palette={theme.editable ? preview : null} />
      {colorGroups.map(({ title, keys }) => (
        <fieldset key={title} disabled={!theme.editable} className="min-w-0">
          <legend className="mb-3 font-semibold">{title}</legend>
          <div className="grid gap-3 @xs:grid-cols-2 @2xl:grid-cols-4">
            {keys.map((key) => (
              <div key={key} className="min-w-0 space-y-1">
                <span className="text-sm text-muted-foreground">{colorFields[key]}</span>
                <ColorPicker
                  label={colorFields[key]}
                  value={draft[key]}
                  fallback={preview[key]}
                  allowAlpha={false}
                  disabled={!theme.editable}
                  invalid={draft[key] !== preview[key]}
                  onValueChange={(value) => changeColor(key, value)}
                />
                {theme.editable && key in changes && (
                  <button
                    type="button"
                    aria-label={`Reset ${colorFields[key]} to ${theme.defaults[key]}`}
                    onClick={() => changeColor(key, theme.defaults[key])}
                    className="flex items-center gap-1.5 rounded text-xs text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <span
                      className="size-3 rounded-sm border border-border"
                      style={{ backgroundColor: theme.defaults[key] }}
                    />
                    Reset to {theme.defaults[key]}
                  </button>
                )}
              </div>
            ))}
          </div>
        </fieldset>
      ))}
      {!valid && (
        <p role="alert" className="text-sm text-danger">
          Enter six hexadecimal digits after # in each highlighted field.
        </p>
      )}
      {theme.editable ? (
        <p className="text-sm text-muted-foreground">
          Leaving Settings discards unsaved edits. Reset colors restores {theme.title} defaults immediately in all windows.
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">
          Saving and resetting colors are disabled for read-only themes.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="white" disabled={!canSave} onClick={save}>
          Save and apply
        </Button>
        <Button type="button" variant="ghost" disabled={!canReset} onClick={reset}>
          Reset colors
        </Button>
      </div>
    </div>
  );
}
