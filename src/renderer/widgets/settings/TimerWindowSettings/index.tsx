import { useTheme } from "@/shared/model/theme";
import {
  TIMER_WINDOW_TEXT_SIZE_LIMITS,
  timerWindowPreferenceText,
  setPreference,
  usePreferences,
} from "@/shared/model/preferences";
import { SettingsNumber, SettingsSwitch } from "@/features/settings";
import { PreferenceRow, ColorPicker } from "@/shared/ui";

const { min, max } = TIMER_WINDOW_TEXT_SIZE_LIMITS;

export function TimerWindowSettings() {
  const timer = usePreferences("timerWindow");
  const { colorDefaults } = useTheme();

  function applyTextSize(input: HTMLInputElement) {
    if (input.validity.valid) {
      setPreference("timerWindow", "textSize", input.valueAsNumber);
    } else {
      input.value = String(timer.textSize);
    }
  }

  return (
    <>
      <SettingsSwitch
        {...timerWindowPreferenceText.resizeToText}
        checked={timer.resizeToText}
        onCheckedChange={(checked) =>
          setPreference("timerWindow", "resizeToText", checked)
        }
      />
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
      <SettingsNumber
        label={timerWindowPreferenceText.textSize}
        defaultValue={timer.textSize}
        min={min}
        max={max}
        onBlur={(event) => applyTextSize(event.currentTarget)}
        onKeyDown={(event) => {
          if (event.key === "Enter") applyTextSize(event.currentTarget);
        }}
      />
    </>
  );
}
