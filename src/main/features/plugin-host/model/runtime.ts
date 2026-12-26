import { isRpcMessage } from "shared/plugins/protocol";
import {
  errorMessage,
  handleHostResponse,
  patchConsole,
  postMessage,
  registerPortListener,
} from "./host-transport";
import { handleHostRequest } from "./handlers";
import { isRunning } from "./host-state";

export function runPluginHost(): void {
  patchConsole(isRunning);
  registerPortListener((raw) => {
    if (!isRpcMessage(raw)) return;

    if (raw.type === "response") {
      handleHostResponse(raw);
      return;
    }

    void Promise.resolve()
      .then(() => handleHostRequest(raw))
      .then((result) => {
        postMessage({
          type: "response",
          id: raw.id,
          result: result ?? null,
        });
      })
      .catch((error: unknown) => {
        postMessage({
          type: "response",
          id: raw.id,
          error: errorMessage(error),
        });
      });
  });
}
