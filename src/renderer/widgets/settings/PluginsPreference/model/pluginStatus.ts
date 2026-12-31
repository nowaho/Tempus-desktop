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
      return "border-success/40 text-success";
    case "starting":
    case "stopping":
      return "border-info/40 text-info";
    case "crashed":
      return "border-destructive/40 text-destructive";
    case "needs-confirmation":
      return "border-warning/40 text-warning";
    case "invalid":
      return "border-destructive/40 text-destructive";
    default:
      return "border-border text-muted-foreground";
  }
}
