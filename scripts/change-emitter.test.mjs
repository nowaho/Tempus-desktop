import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { test } from "node:test";
import {
  publish,
  subscribe,
  unsubscribe,
} from "../src/main/shared/db/change-emitter.ts";

class FakeWebContents extends EventEmitter {
  messages = [];
  destroyed = false;

  isDestroyed() {
    return this.destroyed;
  }

  send(channel, payload) {
    this.messages.push([channel, payload]);
  }

  destroy() {
    this.destroyed = true;
    this.emit("destroyed");
  }
}

test("repeated subscriptions share one listener and deliver once per channel", () => {
  const win = new FakeWebContents();
  for (let i = 0; i < 50; i++) {
    subscribe("activities", win);
    subscribe("sessions", win);
  }
  assert.equal(win.listenerCount("destroyed"), 1);
  publish("activities", 1);
  publish("sessions", 2);
  assert.deepEqual(win.messages, [
    ["activities", 1],
    ["sessions", 2],
  ]);
  win.destroy();
});

test("only the last unsubscribe removes the module's listener", () => {
  const win = new FakeWebContents();
  const external = () => {};
  win.on("destroyed", external);
  subscribe("a", win);
  subscribe("b", win);
  unsubscribe("a", win);
  unsubscribe("a", win);
  assert.equal(win.listenerCount("destroyed"), 2);
  publish("a", 1);
  publish("b", 2);
  assert.deepEqual(win.messages, [["b", 2]]);
  unsubscribe("b", win);
  assert.deepEqual(win.listeners("destroyed"), [external]);
  subscribe("a", win);
  assert.equal(win.listenerCount("destroyed"), 2);
  win.destroy();
});

test("destroying a window removes all its subscriptions and preserves other windows", () => {
  const first = new FakeWebContents();
  const second = new FakeWebContents();
  subscribe("plugins", first);
  subscribe("views", first);
  subscribe("plugins", second);
  first.destroy();
  subscribe("plugins", first);
  assert.equal(first.listenerCount("destroyed"), 0);
  first.isDestroyed = () => assert.fail("destroyed window still registered");
  publish("plugins", 1);
  publish("views", 2);
  assert.deepEqual(second.messages, [["plugins", 1]]);
  second.destroy();
});
