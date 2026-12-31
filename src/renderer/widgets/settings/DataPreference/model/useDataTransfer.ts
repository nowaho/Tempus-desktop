import { useState } from "react";

type TransferAction = "import" | "activities" | "history";

export type TransferStatus = {
  variant: "inform" | "success" | "destructive";
  message: string;
};

function formatStatus(action: TransferAction, activities: number, sessions: number): TransferStatus {
  if (action === "import" && activities === 0 && sessions === 0) {
    return { variant: "inform", message: "No new records to import." };
  }

  const verb = action === "import" ? "Imported" : "Exported";
  const activityCount = `${activities} ${activities === 1 ? "activity" : "activities"}`;
  const sessionCount = `${sessions} ${sessions === 1 ? "session" : "sessions"}`;
  return { variant: "success", message: `${verb} ${activityCount} and ${sessionCount}.` };
}

export function useDataTransfer() {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<TransferStatus | null>(null);

  async function transfer(action: TransferAction) {
    setBusy(true);
    setStatus(null);

    try {
      const api = window.electron.db.transfer;
      const result = action === "import"
        ? await api.import()
        : await api.export(action === "history");

      if (result) {
        setStatus(formatStatus(action, result.activities, result.sessions));
      }
    } catch {
      setStatus({
        variant: "destructive",
        message: action === "import"
          ? "Import failed. Choose a valid Tempus JSON file."
          : "Export failed. Check the save location and try again.",
      });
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
