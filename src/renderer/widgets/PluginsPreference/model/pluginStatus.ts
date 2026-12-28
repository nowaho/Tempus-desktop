import type { PluginStatus } from "shared/plugins/types";

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function isEnabledStatus(status: PluginStatus): boolean {
  return (
    status === "starting" ||
    status === "active" ||
    status === "stopping" ||
    status === "crashed"
  );
}

export function statusLabel(status: PluginStatus): string {
  switch (status) {
    case "starting":
      return "Starting";
    case "active":
      return "Active";
    case "stopping":
      return "Stopping";
    case "crashed":
      return "Crashed";
    case "needs-confirmation":
      return "Needs confirmation";
    case "invalid":
      return "Invalid";
    default:
      return "Disabled";
  }
}

export function statusClass(status: PluginStatus): string {
  switch (status) {
    case "active":
      return "border-emerald-500/40 text-emerald-400";
    case "starting":
    case "stopping":
      return "border-sky-500/40 text-sky-400";
    case "crashed":
      return "border-destructive/40 text-destructive";
    case "needs-confirmation":
      return "border-yellow-500/40 text-yellow-400";
    case "invalid":
      return "border-destructive/40 text-destructive";
    default:
      return "border-border text-muted-foreground";
  }
}
