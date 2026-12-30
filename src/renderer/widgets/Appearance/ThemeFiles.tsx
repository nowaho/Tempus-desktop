import { useRef, useState } from "react";
import { z } from "zod/mini";
import { themeColorsSchema, type Palette } from "shared/plugins/themes";
import { Button } from "@/shared/ui";

// Export resolved colors so recipients can use a preset without its plugin.
// The built-in theme stays a reference to the app's original CSS defaults.
const config = z.strictObject({
  version: z.literal(1),
  colors: z.union([themeColorsSchema, z.literal("default")]),
});

function download(colors: Palette | "default") {
  const json = JSON.stringify({ version: 1, colors }, null, 2);
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([json], { type: "application/json" }),
  );
  link.download = "tempus-theme.json";
  link.click();
  // Allow Chromium to start reading the blob before releasing its URL.
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

interface Props {
  colors: Palette | "default" | undefined;
  editing: boolean;
  onImport: (colors: Palette | "default") => void;
}

export function ThemeFiles({ colors, editing, onImport }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function load(file: File) {
    setError("");
    if (file.size > 65536) {
      setError("Choose a theme file smaller than 64 KB.");
      return;
    }
    setBusy(true);
    try {
      const parsed = config.safeParse(JSON.parse(await file.text()));
      if (!parsed.success) {
        setError(
          "Expected a Tempus v1 theme with seven six-digit hex colors and readable text, or the default preset.",
        );
        return;
      }
      onImport(parsed.data.colors);
    } catch {
      setError("Could not read the file. Choose a valid JSON theme.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mb-4 space-y-2">
      <div className="flex flex-wrap gap-2">
        <input
          ref={input}
          hidden
          type="file"
          accept=".json,application/json"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void load(file);
          }}
        />
        {!editing && (
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => input.current?.click()}
          >
            Import JSON
          </Button>
        )}
        <Button
          variant="outline"
          disabled={!colors}
          onClick={() => colors && download(colors)}
        >
          {editing ? "Export preview" : "Export JSON"}
        </Button>
      </div>
      {error && !editing && (
        <p role="alert" className="text-sm text-danger-soft">
          {error}
        </p>
      )}
    </div>
  );
}
