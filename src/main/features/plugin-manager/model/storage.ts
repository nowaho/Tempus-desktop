import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { app } from "electron";
import type { PluginManifest } from "shared/plugins/types";

export interface PersistedPluginState {
  enabled?: boolean;
  /** Fingerprint of the accepted permissions and entry code. */
  approvedFingerprint?: string | null;
  /** True after code or permissions changed under an enabled plugin. */
  needsConfirmation?: boolean;
  settings?: Record<string, unknown>;
}

export type PluginStateFile = Record<string, PersistedPluginState>;

export function getPluginsDir(): string {
  const dir = path.join(app.getPath("userData"), "plugins");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function getStatePath(): string {
  return path.join(app.getPath("userData"), "plugins-state.json");
}

export function readPluginState(): PluginStateFile {
  try {
    const raw = fs.readFileSync(getStatePath(), "utf8");
    const parsed: unknown = JSON.parse(raw);
    if (
      parsed !== null &&
      typeof parsed === "object" &&
      !Array.isArray(parsed)
    ) {
      return parsed as PluginStateFile;
    }
  } catch {
    // Missing or unreadable state falls back to no plugins enabled.
  }
  return {};
}

export function writePluginState(state: PluginStateFile): void {
  const statePath = getStatePath();
  fs.mkdirSync(path.dirname(statePath), { recursive: true });

  const tempPath = `${statePath}.tmp`;
  fs.writeFileSync(tempPath, `${JSON.stringify(state, null, 2)}\n`, "utf8");
  fs.renameSync(tempPath, statePath);
}

/**
 * The fingerprint covers what the user confirms: the entry code and the
 * declared capabilities. Changing either revokes approval until confirmed.
 */
export function computePluginFingerprint(
  manifest: PluginManifest,
  entrySource: Buffer,
): string {
  const hash = crypto.createHash("sha256");
  const capabilities = [...new Set(manifest.capabilities)].sort();
  hash.update(manifest.main);
  hash.update("\0");
  hash.update(JSON.stringify(capabilities));
  hash.update("\0");
  hash.update(entrySource);
  return hash.digest("hex");
}
