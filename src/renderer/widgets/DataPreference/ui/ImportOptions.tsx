import { Upload } from "lucide-react";
import { Button, ServiceText } from "@/shared/ui";
import { ImportExample } from "./ImportExample";

interface ImportOptionsProps {
  busy: boolean;
  status: string;
  onImport: () => void;
}

export function ImportOptions({ busy, status, onImport }: ImportOptionsProps) {
  return (
    <div className="flex flex-col items-start gap-3">
      <ServiceText variant="inform" className="w-full max-w-2xl">
        Import a Tempus JSON file. Records with matching IDs stay unchanged.
      </ServiceText>
      <Button
        variant="outline"
        className="px-1 text-sm"
        disabled={busy}
        onClick={onImport}
      >
        <Upload className="size-4" /> Import JSON
      </Button>
      <p role="status" className="empty:hidden">{status}</p>
      <ImportExample />
    </div>
  );
}
