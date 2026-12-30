import { useContext, useState } from "react";
import { ThemeFiles } from "./ThemeFiles";
import {
  accentText,
  customDefaults,
  themeColorsSchema,
  type Palette,
} from "shared/plugins/themes";
import { usePreference } from "@/shared/model/preferences";
import { themeKey, ThemeOptionsContext } from "@/shared/model/theme";
import {
  Button,
  ColorPicker,
  PreferenceRow,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui";

const fields = {
  page: "Page",
  surface: "Panels",
  raised: "Raised controls",
  text: "Text",
  muted: "Secondary text",
  border: "Borders",
  accent: "Buttons and charts",
} satisfies Record<keyof Palette, string>;

export function Appearance() {
  const [selected, select] = usePreference("appearance", "themeId");
  const [custom, save] = usePreference("appearance", "custom");
  const themes = useContext(ThemeOptionsContext);
  const active = themes.find((theme) => themeKey(theme) === selected);
  const missing = !active && selected !== "default" && selected !== "custom";
  const [draft, setDraft] = useState<Palette | null>(null);
  const valid = draft && themeColorsSchema.safeParse(draft).success;

  return (
    <>
      <PreferenceRow
        title="Theme"
        description="Applies to all windows. Custom mini timer colors take priority."
        className="max-sm:grid-cols-1"
      >
        {(props) => (
          <Select value={selected} onValueChange={select}>
            <SelectTrigger {...props} className="w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="default">Tempus dark</SelectItem>
              <SelectItem value="custom">My theme</SelectItem>
              {missing && (
                <SelectItem disabled value={selected}>
                  Unavailable
                </SelectItem>
              )}
              {themes.map((theme) => (
                <SelectItem key={themeKey(theme)} value={themeKey(theme)}>
                  {theme.title} · {theme.pluginId}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </PreferenceRow>
      {missing && (
        <p role="status" className="mb-3 text-sm text-muted-foreground">
          Using Tempus dark until the selected plugin is active again.
        </p>
      )}
      <ThemeFiles
        editing={draft !== null}
        colors={
          draft
            ? valid
              ? draft
              : undefined
            : (active?.colors ??
              (selected === "custom"
                ? custom
                : missing
                  ? undefined
                  : "default"))
        }
        onImport={(colors) => {
          if (colors === "default") select("default");
          else setDraft(colors);
        }}
      />
      {!draft ? (
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={() => setDraft(custom)}>
            Edit my theme
          </Button>
          {active && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setDraft(active.colors)}
            >
              Customize a copy
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-4 pb-4">
          <div
            className="rounded-xl border p-4"
            style={{ backgroundColor: draft.page, borderColor: draft.border }}
          >
            <div
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg p-4"
              style={{ backgroundColor: draft.surface, color: draft.text }}
            >
              <div>
                <p className="font-semibold">My theme</p>
                <p className="text-sm" style={{ color: draft.muted }}>
                  25 minutes of focus
                </p>
              </div>
              <div className="flex gap-2" aria-hidden="true">
                <span
                  className="rounded-lg px-3 py-2"
                  style={{ backgroundColor: draft.raised }}
                >
                  Pause
                </span>
                <span
                  className="rounded-lg px-3 py-2"
                  style={{
                    backgroundColor: draft.accent,
                    color: accentText(draft.accent),
                  }}
                >
                  Start
                </span>
              </div>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {(Object.keys(fields) as (keyof Palette)[]).map((key) => (
              <div key={key} className="space-y-1">
                <p className="text-sm">{fields[key]}</p>
                <ColorPicker
                  opaque
                  label={fields[key]}
                  value={draft[key]}
                  fallback={customDefaults[key]}
                  onValueChange={(hex) =>
                    setDraft({ ...draft, [key]: hex.slice(0, 7) })
                  }
                />
              </div>
            ))}
          </div>
          <p role="status" className="text-sm text-muted-foreground">
            {valid
              ? "Saving replaces My theme and applies it in all windows."
              : "Lighten both text colors or darken the backgrounds for at least 4.5:1 contrast."}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="white"
              disabled={!valid}
              onClick={() => {
                save(draft);
                select("custom");
                setDraft(null);
              }}
            >
              Save and apply
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDraft(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setDraft(customDefaults)}
            >
              Reset colors
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
