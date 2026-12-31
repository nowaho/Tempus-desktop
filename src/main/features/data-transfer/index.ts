import { dialog, ipcMain } from "electron";
import { readFile, writeFile } from "node:fs/promises";
import { DB_CHANNELS } from "shared/ipc/db";
import { getDb } from "#/shared/db";
import { publish, subscribe } from "#/shared/db/change-emitter";
import { exportData, importData } from "./backup";

const filters = [{ name: "Tempus JSON", extensions: ["json"] }];

export function registerDataTransfer() {
  const channels = DB_CHANNELS.transfer;
  ipcMain.on(channels.changed, event => subscribe(channels.changed, event.sender));
  ipcMain.handle(channels.export, async (_, includeSessions: boolean) => {
    const { canceled, filePath } = await dialog.showSaveDialog({
      filters,
      defaultPath: `tempus-${includeSessions ? "history" : "activities"}-${new Date().toISOString().slice(0, 10)}.json`,
    });
    if (canceled || !filePath) return null;
    const data = exportData(getDb(), includeSessions);
    await writeFile(filePath, JSON.stringify(data, null, 2));
    return { activities: data.activities.length, sessions: data.sessions.length };
  });
  ipcMain.handle(channels.import, async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog({
      filters, properties: ["openFile"],
    });
    if (canceled || !filePaths[0]) return null;
    const result = importData(getDb(), JSON.parse(await readFile(filePaths[0], "utf8")));
    if (result.activities || result.sessions) publish(channels.changed, null);
    return result;
  });
}
