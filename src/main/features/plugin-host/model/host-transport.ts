import { format } from "node:util";
import type {
  RpcMessage,
  RpcResponseMessage,
} from "shared/plugins/protocol";

interface ParentPort {
  on(event: "message", listener: (event: { data: unknown }) => void): void;
  postMessage(message: unknown): void;
}

const parentPort = (process as unknown as { parentPort?: ParentPort })
  .parentPort;
if (!parentPort) {
  throw new Error("Plugin host must run in an Electron utility process");
}
const port: ParentPort = parentPort;

const RPC_TIMEOUT_MS = 10_000;

const hostConsole = {
  log: console.log.bind(console),
  info: console.info.bind(console),
  warn: console.warn.bind(console),
  error: console.error.bind(console),
  debug: console.debug.bind(console),
};

interface PendingHostRequest {
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

const pendingRequests = new Map<number, PendingHostRequest>();
let nextRequestId = 1;

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function postMessage(message: RpcMessage): void {
  try {
    port.postMessage(message);
  } catch (error) {
    hostConsole.error(
      `[plugin-host] postMessage failed: ${errorMessage(error)}`,
    );
  }
}

export function callMain<T>(method: string, params: unknown): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const id = nextRequestId++;
    const timer = setTimeout(() => {
      pendingRequests.delete(id);
      reject(new Error(`Main did not respond to "${method}"`));
    }, RPC_TIMEOUT_MS);

    pendingRequests.set(id, {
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

    postMessage({ type: "request", id, method, params });
  });
}

/** Fire-and-forget RPC used by subscription methods that return void. */
export function notifyMain(method: string, params: unknown): void {
  void callMain(method, params).catch((error: unknown) => {
    hostConsole.error(
      `[plugin-host] "${method}" failed: ${errorMessage(error)}`,
    );
  });
}

export function handleHostResponse(raw: RpcResponseMessage): void {
  const pending = pendingRequests.get(raw.id);
  if (!pending) return;
  pendingRequests.delete(raw.id);
  if (raw.error !== undefined) {
    pending.reject(new Error(raw.error));
  } else {
    pending.resolve(raw.result);
  }
}

export function registerPortListener(
  listener: (raw: unknown) => void,
): void {
  port.on("message", (event) => {
    listener(event.data);
  });
}

export function patchConsole(isRunning: () => boolean): void {
  const forward = (
    level: "log" | "info" | "warn" | "error" | "debug",
    original: (...args: unknown[]) => void,
  ) => {
    return (...args: unknown[]): void => {
      original(...args);
      if (!isRunning()) return;
      const message = format(...args);
      void callMain("logs.append", { level, message }).catch(() => {
        // Logging must never break the plugin or host.
      });
    };
  };

  console.log = forward("log", hostConsole.log);
  console.info = forward("info", hostConsole.info);
  console.warn = forward("warn", hostConsole.warn);
  console.error = forward("error", hostConsole.error);
  console.debug = forward("debug", hostConsole.debug);
}
