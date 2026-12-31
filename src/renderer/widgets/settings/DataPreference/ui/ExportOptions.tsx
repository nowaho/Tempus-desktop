import { Download } from "lucide-react";
import { Button, ServiceText } from "@/shared/ui";

interface ExportOptionsProps {
  busy: boolean;
  onExportHistory: () => void;
  onExportActivities: () => void;
}

export function ExportOptions({
  busy,
  onExportHistory,
  onExportActivities,
}: ExportOptionsProps) {
  return (
    <div className="flex flex-col items-start gap-2">
      <ServiceText variant="inform" className="w-full max-w-2xl">
        Save a JSON file with all activities. Include completed sessions to keep
        their pauses too.
      </ServiceText>
      <div className="flex flex-wrap gap-4">
        <Button
          variant="outline"
          className="px-4 text-sm"
          disabled={busy}
          onClick={onExportHistory}
        >
          <Download className="size-4" /> Export activities &amp; sessions
        </Button>
        <Button
          variant="outline"
          className="px-4 text-sm"
          disabled={busy}
          onClick={onExportActivities}
        >
          <Download className="size-4" /> Export activities only
        </Button>
      </div>
    </div>
  );
}
