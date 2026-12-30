import { useEffect } from "react";
import { usePreference } from "@/shared/model/preferences";

export function McpSyncProvider() {
  const [backgroundMcp] = usePreference("mcp", "backgroundMcp");

  useEffect(() => {
    window.electron?.mcp?.setBackgroundMode(backgroundMcp);
  }, [backgroundMcp]);

  return null;
}
