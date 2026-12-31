import { PreferenceRow, Switch } from "@/shared/ui";

interface SettingsSwitchProps {
  title: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

export function SettingsSwitch({
  title,
  description,
  checked,
  onCheckedChange,
}: SettingsSwitchProps) {
  return (
    <PreferenceRow title={title} description={description}>
      {(controlProps) => (
        <Switch
          {...controlProps}
          checked={checked}
          onCheckedChange={onCheckedChange}
        />
      )}
    </PreferenceRow>
  );
}
