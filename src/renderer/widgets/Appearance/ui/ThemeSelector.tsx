import type { UiPreferences } from "@/shared/model/preferences";
import {
  PreferenceRow,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui";

interface ThemeSelectorProps {
  themeId: UiPreferences["appearance"]["themeId"];
  onSelect: (id: string) => void;
}

export function ThemeSelector({ themeId, onSelect }: ThemeSelectorProps) {
  return (
    <PreferenceRow
      title="Theme"
      description="Applies to all windows. Custom mini timer colors take priority."
      className="max-sm:grid-cols-1"
    >
      {(controlProps) => (
        <Select value={themeId} onValueChange={onSelect}>
          <SelectTrigger {...controlProps} className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="default">Tempus dark</SelectItem>
            <SelectItem value="custom">My theme</SelectItem>
          </SelectContent>
        </Select>
      )}
    </PreferenceRow>
  );
}
