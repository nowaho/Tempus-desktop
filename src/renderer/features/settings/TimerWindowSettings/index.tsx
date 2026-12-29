import { useState } from "react";
import {
  TIMER_WINDOW_TEXT_SIZE_LIMITS,
  timerWindowPreferenceText,
  setPreference,
  usePreferences,
} from "@/shared/model/preferences";
import { Input, PreferenceRow, Switch, ColorPicker } from "@/shared/ui";

const { min, max } = TIMER_WINDOW_TEXT_SIZE_LIMITS;

export function TimerWindowSettings() {
  const timer = usePreferences("timerWindow");
  const [colorDefaults] = useState(() => {
    const theme = getComputedStyle(document.documentElement);
    return {
      backgroundColor: theme.getPropertyValue("--surface").trim() || "#0b0b0b",
      fontColor: theme.getPropertyValue("--foreground").trim() || "#fafafa",
    };
  });

  function applyTextSize(input: HTMLInputElement) {
    if (input.validity.valid) {
      setPreference("timerWindow", "textSize", input.valueAsNumber);
    } else {
      input.value = String(timer.textSize);
    }
  }

  return (
    <>
      <PreferenceRow {...timerWindowPreferenceText.resizeToText}>
        {(controlProps) => (
          <Switch
            {...controlProps}
            checked={timer.resizeToText}
            onCheckedChange={(checked) =>
              setPreference("timerWindow", "resizeToText", checked)
            }
          />
        )}
      </PreferenceRow>
      {(["backgroundColor", "fontColor"] as const).map((name) => (
        <PreferenceRow key={name} {...timerWindowPreferenceText[name]}>
          {(controlProps) => (
            <ColorPicker
              {...controlProps}
              label={timerWindowPreferenceText[name].title}
              value={timer[name]}
              fallback={colorDefaults[name]}
              onValueChange={(hex) => setPreference("timerWindow", name, hex)}
            />
          )}
        </PreferenceRow>
      ))}
      <PreferenceRow
        {...timerWindowPreferenceText.textSize}
        className="max-sm:grid-cols-1"
      >
        {(controlProps) => (
          <Input
            {...controlProps}
            type="number"
            defaultValue={timer.textSize}
            min={min}
            max={max}
            step={1}
            required
            className="w-28"
            onBlur={(event) => applyTextSize(event.currentTarget)}
            onKeyDown={(event) => {
              if (event.key === "Enter") applyTextSize(event.currentTarget);
            }}
          />
        )}
      </PreferenceRow>
    </>
  );
}
