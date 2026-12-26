import type {
  RpcMessage,
  RpcResponseMessage,
} from "shared/plugins/protocol";
import type { RunningPlugin } from "./types";

export function toErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function sendPluginRequest<T>(
  running: RunningPlugin,
  method: string,
  params: unknown,
  timeoutMs: number,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    if (running.disposed) {
      reject(new Error(`Plugin "${running.pluginId}" is not running`));
      return;
    }

    const id = running.nextRequestId++;
    const timer = setTimeout(() => {
      running.pending.delete(id);
      reject(
        new Error(
          `Plugin "${running.pluginId}" did not respond to "${method}"`,
        ),
      );
    }, timeoutMs);

    running.pending.set(id, {
      resolve: (value) => {
        clearTimeout(timer);
        resolve(value as T);
      },
      reject: (error) => {
        clearTimeout(timer);
        reject(error);
      },
      timer,
    });

    const message: RpcMessage = {
      type: "request",
      id,
      method,
      params,
    };

    try {
      running.process.postMessage(message);
    } catch (error) {
      clearTimeout(timer);
      running.pending.delete(id);
      reject(
        new Error(
          `Could not send "${method}" to plugin "${running.pluginId}": ${toErrorMessage(error)}`,
        ),
      );
    }
  });
}

export function sendPluginNotification(
  running: RunningPlugin,
  method: string,
  params: unknown,
): void {
  if (running.disposed) return;

  const message: RpcMessage = {
    type: "request",
    id: running.nextRequestId++,
    method,
    params,
  };

  try {
    running.process.postMessage(message);
  } catch (error) {
    console.error(
      `[plugins] Could not notify "${running.pluginId}" (${method}):`,
      error,
    );
  }
}

export function postResponse(
  running: RunningPlugin,
  response: RpcMessage,
): void {
  if (running.disposed) return;
  try {
    running.process.postMessage(response);
  } catch (error) {
    console.error(
      `[plugins] Could not respond to "${running.pluginId}":`,
      error,
    );
  }
}

export function handlePluginResponse(
  running: RunningPlugin,
  raw: RpcResponseMessage,
): void {
  const pending = running.pending.get(raw.id);
  if (!pending) return;
  running.pending.delete(raw.id);
  if (raw.error !== undefined) {
    pending.reject(new Error(raw.error));
  } else {
    pending.resolve(raw.result);
  }
}
