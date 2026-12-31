import { SettingsSwitch } from "@/features/settings";
import { mcpPreferenceText, usePreference } from "@/shared/model/preferences";

export function McpPreference() {
  const [checked, setChecked] = usePreference("mcp", "backgroundMcp");
  return (
    <SettingsSwitch
      {...mcpPreferenceText.backgroundMcp}
      checked={checked}
      onCheckedChange={setChecked}
    />
  );
}
