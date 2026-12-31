import { useState } from "react";

type TransferAction = "import" | "activities" | "history";

function formatStatus(action: TransferAction, activities: number, sessions: number) {
  if (action === "import" && activities === 0 && sessions === 0) {
    return "No new records to import.";
  }

  const verb = action === "import" ? "Imported" : "Exported";
  const activityCount = `${activities} ${activities === 1 ? "activity" : "activities"}`;
  const sessionCount = `${sessions} ${sessions === 1 ? "session" : "sessions"}`;
  return `${verb} ${activityCount} and ${sessionCount}.`;
}

export function useDataTransfer() {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");

  async function transfer(action: TransferAction) {
    setBusy(true);
    setStatus("");

    try {
      const api = window.electron.db.transfer;
      const result = action === "import"
        ? await api.import()
        : await api.export(action === "history");

      if (result) {
        setStatus(formatStatus(action, result.activities, result.sessions));
      }
    } catch {
      setStatus(
        action === "import"
          ? "Import failed. Choose a valid Tempus JSON file."
          : "Export failed. Check the save location and try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return {
    busy,
    status,
    importData: () => transfer("import"),
    exportHistory: () => transfer("history"),
    exportActivities: () => transfer("activities"),
  };
}
