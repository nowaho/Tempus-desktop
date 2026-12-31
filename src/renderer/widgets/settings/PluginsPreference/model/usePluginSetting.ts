import { useState } from "react";
import type {
  PluginsSnapshot,
  PluginSettingDefinition,
  PluginSettingValue,
} from "shared/plugins/types";
import { pluginsApi } from "@/shared/ipc/plugins";

import { errorMessage } from "./pluginStatus";

export function usePluginSetting({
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
  const [draft, setDraft] = useState(
    setting.type === "boolean" ? "" : String(value ?? ""),
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(next: PluginSettingValue) {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const nextSnapshot = await pluginsApi.setSetting(
        pluginId,
        setting.key,
        next,
      );
      onSaved(nextSnapshot);
    } catch (saveError) {
      setError(errorMessage(saveError));
    } finally {
      setPending(false);
    }
  }

  async function commitDraft() {
    if (pending || setting.type === "boolean") return;
    if (setting.type === "number") {
      const raw = draft.trim();
      const parsed = Number(raw);
      if (raw.length === 0 || !Number.isFinite(parsed)) {
        setError("Enter a valid number");
        return;
      }
      if (parsed === value) return;
      await save(parsed);
      return;
    }
    if (draft === (value ?? "")) return;
    await save(draft);
  }

  return {
    draft,
    setDraft,
    pending,
    error,
    save,
    commitDraft,
  };
}
