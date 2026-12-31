import { Download, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { showNotification } from "@/shared/model/notification";
import { Button, ServiceText } from "@/shared/ui";
import { downloadTheme, readThemeFile, type ThemeFilesProps } from "../model";

export function ThemeFiles({ colors, onImport }: ThemeFilesProps) {
  const input = useRef<HTMLInputElement>(null);
  const [reading, setReading] = useState(false);

  function exportFile() {
    if (!colors) return;
    try {
      downloadTheme(colors);
    } catch (error) {
      showNotification({
        title: "Could not export theme",
        message: error instanceof Error ? error.message : "Could not start the download.",
        type: "error",
      });
    }
  }

  async function importFile(element: HTMLInputElement) {
    const file = element.files?.[0];
    element.value = "";
    if (!file || !onImport) return;
    setReading(true);
    try {
      const imported = await readThemeFile(file);
      // Changing themes or leaving Settings unmounts this input.
      if (input.current === element) onImport(imported);
    } catch (error) {
      if (input.current !== element) return;
      showNotification({
        title: "Could not import theme",
        message: error instanceof Error ? error.message : "Could not read the theme file.",
        type: "error",
      });
    } finally {
      setReading(false);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2 pb-2">
        <input
          hidden
          ref={input}
          type="file"
          accept=".json,application/json"
          disabled={!onImport || reading}
          onChange={(event) => importFile(event.currentTarget)}
        />
        <Button
          type="button"
          variant="outline"
          className="px-4 text-sm"
          disabled={!onImport || reading}
          onClick={() => input.current?.click()}
        >
          <Upload aria-hidden="true" className="size-4" />
          Import JSON
        </Button>
        <Button
          type="button"
          variant="outline"
          className="px-4 text-sm"
          disabled={!colors || reading}
          onClick={exportFile}
        >
          <Download aria-hidden="true" className="size-4" />
          Export JSON
        </Button>
      </div>
      {onImport && (
        <div className="flex flex-col gap-2 pb-2">
          <ServiceText variant="warning">
            Importing replaces your draft. Importing a Tempus dark file switches themes immediately.
          </ServiceText>
          <ServiceText variant="inform">
            Export includes unsaved colors.
          </ServiceText>
        </div>
      )}
    </div>
  );
}
