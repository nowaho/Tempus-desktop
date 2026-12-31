import type { ComponentProps } from "react";
import { Input, PreferenceRow } from "@/shared/ui";

type SettingsNumberProps = ComponentProps<typeof Input> & {
  label: Pick<ComponentProps<typeof PreferenceRow>, "title" | "description">;
};

export function SettingsNumber({
  label,
  children,
  ...inputProps
}: SettingsNumberProps) {
  return (
    <PreferenceRow {...label} className="max-sm:grid-cols-1">
      {(controlProps) => (
        <div className="flex items-center gap-2">
          <Input
            {...inputProps}
            {...controlProps}
            type="number"
            step={1}
            required
            className="w-28"
          />
          {children}
        </div>
      )}
    </PreferenceRow>
  );
}
