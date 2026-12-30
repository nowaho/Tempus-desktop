import type { WebContents } from "electron";

type Subscription = {
  channels: Set<string>;
  onDestroyed: () => void;
};

// All channels for a renderer share a single destruction listener.
const subscribers = new Map<WebContents, Subscription>();

export function subscribe(channel: string, webContents: WebContents): void {
  if (webContents.isDestroyed()) return;

  const existing = subscribers.get(webContents);
  if (existing) {
    existing.channels.add(channel);
    return;
  }

  const onDestroyed = () => {
    subscribers.delete(webContents);
  };
  subscribers.set(webContents, { channels: new Set([channel]), onDestroyed });
  webContents.once("destroyed", onDestroyed);
}

export function unsubscribe(channel: string, webContents: WebContents): void {
  const subscription = subscribers.get(webContents);
  if (!subscription) return;

  subscription.channels.delete(channel);
  if (subscription.channels.size === 0) {
    webContents.off("destroyed", subscription.onDestroyed);
    subscribers.delete(webContents);
  }
}

export function publish(channel: string, payload: unknown): void {
  for (const [webContents, { channels }] of subscribers) {
    if (channels.has(channel) && !webContents.isDestroyed()) {
      webContents.send(channel, payload);
    }
  }
}
