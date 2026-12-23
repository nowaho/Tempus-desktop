import type { AppEventMap, AppEventType } from "shared/plugins/events";
import { APP_EVENT_TYPES } from "shared/plugins/events";

type AnyEventHandler = (payload: unknown) => void | Promise<void>;

const listeners = new Map<AppEventType, Set<AnyEventHandler>>();

/** Subscribe to a domain event. Returns an unsubscribe function. */
export function onAppEvent<K extends AppEventType>(
  type: K,
  handler: (payload: AppEventMap[K]) => void | Promise<void>,
): () => void {
  let handlers = listeners.get(type);
  if (!handlers) {
    handlers = new Set();
    listeners.set(type, handlers);
  }

  const wrapped = handler as AnyEventHandler;
  handlers.add(wrapped);

  return () => {
    handlers.delete(wrapped);
    if (handlers.size === 0) listeners.delete(type);
  };
}

/**
 * Emit a domain event synchronously. A failing listener never breaks the
 * caller or other listeners.
 */
export function emitAppEvent<K extends AppEventType>(
  type: K,
  payload: AppEventMap[K],
): void {
  const handlers = listeners.get(type);
  if (!handlers) return;

  for (const handler of [...handlers]) {
    try {
      const result = handler(payload);
      if (result instanceof Promise) {
        result.catch((error: unknown) => {
          console.error(`[events] "${type}" listener failed`, error);
        });
      }
    } catch (error) {
      console.error(`[events] "${type}" listener failed`, error);
    }
  }
}

/** Log every domain event to the main-process console. */
export function registerEventLogger(): () => void {
  const unsubscribers = APP_EVENT_TYPES.map((type) =>
    onAppEvent(type, (payload) => {
      console.log(`[event] ${type}`, payload);
    }),
  );

  return () => {
    for (const unsubscribe of unsubscribers) unsubscribe();
  };
}
