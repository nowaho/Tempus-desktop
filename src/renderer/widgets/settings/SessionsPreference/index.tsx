import { SettingsSwitch, TimerTextSize } from "@/features/settings";
import {
  sessionPreferenceText,
  usePreferences,
  setPreference,
} from "@/shared/model/preferences";

const options = [
  "showTimerControls",
  "showForm",
  "showPauseDuration",
  "selectFirstActiveSession",
  "showSidebarInSessionsFullscreen",
] as const;

export function SessionsPreference() {
  const preferences = usePreferences("sessions");
  return (
    <>
      {options.map((option) => (
        <SettingsSwitch
          key={option}
          {...sessionPreferenceText[option]}
          checked={preferences[option]}
          onCheckedChange={(checked) =>
            setPreference("sessions", option, checked)
          }
        />
      ))}
      <TimerTextSize />
    </>
  );
}
