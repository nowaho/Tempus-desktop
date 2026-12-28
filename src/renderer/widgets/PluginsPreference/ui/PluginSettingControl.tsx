import { useId } from "react";
import type {
  PluginsSnapshot,
  PluginSettingDefinition,
  PluginSettingValue,
} from "shared/plugins/types";
import { Input, Label, Switch } from "@/shared/ui";

import { usePluginSetting } from "../model/usePluginSetting";

export function PluginSettingControl({
  pluginId,
  setting,
  value,
  onSaved,
}: {
  pluginId: string;
  setting: PluginSettingDefinition;
  value: PluginSettingValue | undefined;
  onSaved: (snapshot: PluginsSnapshot) => void;
}) {
  const inputId = useId();
  const { draft, setDraft, pending, error, save, commitDraft } =
    usePluginSetting({ pluginId, setting, value, onSaved });

  if (setting.type === "boolean") {
    return (
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor={inputId} className="font-normal">
            {setting.label}
          </Label>
          <Switch
            id={inputId}
            checked={value === true}
            disabled={pending}
            onCheckedChange={(checked) => void save(checked)}
          />
        </div>
        {setting.description && (
          <p className="text-xs text-muted-foreground">{setting.description}</p>
        )}
        {error && (
          <p role="alert" className="break-words text-xs text-destructive">
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={inputId}>{setting.label}</Label>
      <Input
        id={inputId}
        type={setting.type === "number" ? "number" : "text"}
        step={setting.type === "number" ? "any" : undefined}
        value={draft}
        disabled={pending}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => void commitDraft()}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            event.currentTarget.blur();
          }
        }}
      />
      {setting.description && (
        <p className="text-xs text-muted-foreground">{setting.description}</p>
      )}
      {error && (
        <p role="alert" className="break-words text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
