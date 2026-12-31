import { SettingsSwitch } from "@/features/settings";
import {
  fastStartPreferenceText,
  usePreferences,
  setPreference,
} from "@/shared/model/preferences";

const options = ["routeToSessions", "fullscreen"] as const;

export function FastStartPreference() {
  const preferences = usePreferences("fastStart");
  return (
    <>
      {options.map((option) => (
        <SettingsSwitch
          key={option}
          {...fastStartPreferenceText[option]}
          checked={preferences[option]}
          onCheckedChange={(checked) =>
            setPreference("fastStart", option, checked)
          }
        />
      ))}
    </>
  );
}
