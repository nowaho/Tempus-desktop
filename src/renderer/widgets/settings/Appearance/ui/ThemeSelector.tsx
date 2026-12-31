import type { ThemeDefinition } from "@/shared/model/theme";
import {
  PreferenceRow,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui";

interface ThemeSelectorProps {
  themes: readonly ThemeDefinition[];
  themeId: string;
  onSelect: (id: string) => void;
}

export function ThemeSelector({ themes, themeId, onSelect }: ThemeSelectorProps) {
  return (
    <PreferenceRow
      title="Theme"
      description="Applies to all windows. Custom mini timer colors take priority."
      className="max-sm:grid-cols-1"
    >
      {(controlProps) => (
        <Select value={themeId} onValueChange={onSelect}>
          <SelectTrigger {...controlProps} className="w-48">
            <SelectValue placeholder="Tempus dark" />
          </SelectTrigger>
          <SelectContent>
            {themes.map(({ id, title }) => (
              <SelectItem key={id} value={id}>{title}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </PreferenceRow>
  );
}
