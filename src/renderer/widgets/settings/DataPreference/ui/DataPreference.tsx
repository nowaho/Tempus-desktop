import { useDataTransfer } from "../model/useDataTransfer";
import { ExportOptions } from "./ExportOptions";
import { ImportOptions } from "./ImportOptions";

export function DataPreference() {
  const { busy, status, importData, exportHistory, exportActivities } = useDataTransfer();

  return (
    <div className="flex min-w-0 flex-col gap-2 pb-2 text-sm">
      <ExportOptions
        busy={busy}
        onExportHistory={exportHistory}
        onExportActivities={exportActivities}
      />
      <ImportOptions busy={busy} status={status} onImport={importData} />
    </div>
  );
}
