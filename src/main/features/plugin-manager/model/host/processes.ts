import path from "node:path";
import { utilityProcess, type UtilityProcess } from "electron";
import type { ActivateParams } from "shared/plugins/protocol";
import {
  clearPluginLogs,
  getPluginInfo,
  isPluginEnabledInState,
  setPluginRuntimeStatus,
} from "../manager";
import { notifyActivePluginMcpTools } from "../mcp";
import { activatePluginUi } from "../views";
import { handlePluginMessage, handleProcessExit } from "./incoming";
import {
  addRunningPlugin,
  cleanupRunning,
  getRunningPlugin,
  hasRunningPlugin,
  listRunningPlugins,
} from "./state";
import { sendPluginRequest, toErrorMessage } from "./transport";
import {
  ACTIVATE_TIMEOUT_MS,
  DEACTIVATE_TIMEOUT_MS,
  type RunningPlugin,
} from "./types";

export async function startPlugin(pluginId: string): Promise<void> {
  if (hasRunningPlugin(pluginId)) return;

  const info = getPluginInfo(pluginId);
  if (!info || info.status === "invalid" || !info.manifest) {
    throw new Error(
      info?.error ?? `Plugin "${pluginId}" is not available`,
    );
  }
  if (!isPluginEnabledInState(pluginId)) {
    throw new Error(`Plugin "${pluginId}" is not enabled`);
  }

  const entryPath = path.join(info.dir, info.manifest.main);
  clearPluginLogs(pluginId);
  setPluginRuntimeStatus(pluginId, "starting");

  let child: UtilityProcess;
  try {
    child = utilityProcess.fork(
      path.join(import.meta.dirname, "plugin-host.js"),
      [],
      {
        serviceName: `Tempus Plugin: ${info.name}`,
        cwd: info.dir,
      },
    );
  } catch (error) {
    const message = `Failed to start plugin process: ${toErrorMessage(error)}`;
    console.error(`[plugins] "${pluginId}": ${message}`);
    setPluginRuntimeStatus(pluginId, "crashed", message);
    return;
  }

  const running: RunningPlugin = {
    pluginId,
    manifest: info.manifest,
    process: child,
    nextRequestId: 1,
    pending: new Map(),
    eventUnsubscribers: new Map(),
    commandUnsubscribers: new Map(),
    stopping: false,
    disposed: false,
  };
  addRunningPlugin(running);

  child.on("message", (message: unknown) => {
    handlePluginMessage(running, message);
  });
  child.on("exit", (code: number) => {
    handleProcessExit(running, code);
  });
  child.on("error", (type, location) => {
    console.error(
      `[plugins] "${pluginId}" process error (${type}) at ${location}`,
    );
  });

  try {
    const activateParams: ActivateParams = {
      pluginDir: info.dir,
      entryPath,
    };
    await sendPluginRequest(
      running,
      "activate",
      activateParams,
      ACTIVATE_TIMEOUT_MS,
    );
    if (running.disposed || running.stopping) return;
    activatePluginUi(running.manifest);
    notifyActivePluginMcpTools(running.pluginId);
    setPluginRuntimeStatus(pluginId, "active");
    console.log(`[plugins] "${pluginId}" activated`);
  } catch (error) {
    if (running.disposed) return;
    const message = `Plugin "${pluginId}" failed to activate: ${toErrorMessage(error)}`;
    console.error(`[plugins] ${message}`);
    running.stopping = true;
    cleanupRunning(running);
    try {
      child.kill();
    } catch (killError) {
      console.error(`[plugins] Could not kill "${pluginId}":`, killError);
    }
    setPluginRuntimeStatus(pluginId, "crashed", message);
  }
}

export async function stopPlugin(pluginId: string): Promise<void> {
  const running = getRunningPlugin(pluginId);
  if (!running) return;

  running.stopping = true;
  setPluginRuntimeStatus(pluginId, "stopping");

  try {
    await sendPluginRequest(
      running,
      "deactivate",
      {},
      DEACTIVATE_TIMEOUT_MS,
    );
  } catch (error) {
    console.warn(
      `[plugins] "${pluginId}" deactivate failed: ${toErrorMessage(error)}`,
    );
  }

  cleanupRunning(running);
  try {
    running.process.kill();
  } catch (error) {
    console.error(`[plugins] Could not stop "${pluginId}":`, error);
  }
}

export async function stopAllPlugins(): Promise<void> {
  const ids = listRunningPlugins().map((running) => running.pluginId);
  await Promise.all(ids.map((pluginId) => stopPlugin(pluginId)));
}

/** Synchronous cleanup used on app quit. */
export function killAllPlugins(): void {
  for (const running of listRunningPlugins()) {
    running.stopping = true;
    cleanupRunning(running);
    try {
      running.process.kill();
    } catch (error) {
      console.error(
        `[plugins] Could not stop "${running.pluginId}" on quit:`,
        error,
      );
    }
  }
}
