import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:net";
import { createInterface } from "node:readline";

// Run after npm run build:mcp. Always use an isolated endpoint.
test(
  "stdio session and dynamic plugin tools",
  { timeout: 15000 },
  async (t) => {
    const user = "test-" + process.pid;
    const path =
      process.platform === "win32"
        ? `\\\\.\\pipe\\tempus-mcp-${user}`
        : `/tmp/tempus-mcp-${user}.sock`;
    const plugin = {
      name: "test__echo",
      description: "Echo",
      inputSchema: {
        type: "object",
        properties: { text: { type: "string" } },
        required: ["text"],
      },
    };
    let subscription;
    const sessions = [];
    const app = createServer((socket) => {
      createInterface({ input: socket }).on("line", (line) => {
        const { id, method, params } = JSON.parse(line);
        let result;
        switch (method) {
          case "subscribe_plugin_tools":
            subscription = socket;
            result = { tools: [plugin] };
            break;
          case "add_session":
            sessions.push(params);
            result = params;
            break;
          case "list_sessions":
            result = sessions;
            break;
          case "call_plugin_tool":
            assert.equal(params.name, plugin.name);
            result = params.arguments.text;
            break;
          default:
            assert.fail(method);
        }
        const payload = Buffer.from(JSON.stringify({ id, result }) + "\n");
        const split = payload.indexOf("🌙") + 1;
        socket.write(payload.subarray(0, split));
        setImmediate(() => socket.write(payload.subarray(split)));
      });
    });
    app.listen(path);
    await once(app, "listening");
    t.after(() => app.close());
    const child = spawn(process.execPath, ["dist-electron/mcp/index.js"], {
      env: {
        ...process.env,
        USER: process.platform === "win32" ? user + "-shell" : user,
        USERNAME: user,
        TMPDIR: "/tmp",
      },
      stdio: ["pipe", "pipe", "inherit"],
    });
    t.after(() => child.kill());
    const lines = createInterface({ input: child.stdout })[
      Symbol.asyncIterator
    ]();
    let id = 0;
    function send(method, params, id) {
      child.stdin.write(
        JSON.stringify({ jsonrpc: "2.0", method, params, id }) + "\n",
      );
    }
    async function next() {
      const { value } = await lines.next();
      assert.ok(value, "MCP process exited");
      return JSON.parse(value);
    }
    async function request(method, params = {}) {
      send(method, params, ++id);
      const response = await next();
      assert.equal(response.id, id, JSON.stringify(response));
      assert.ok(response.result, JSON.stringify(response.error));
      return response.result;
    }
    await request("initialize", {
      protocolVersion: "2025-11-25",
      capabilities: {},
      clientInfo: { name: "test", version: "1" },
    });
    send("notifications/initialized", {});
    const names = async () =>
      (await request("tools/list")).tools.map((tool) => tool.name).sort();
    assert.deepEqual(await names(), [
      "add_session",
      "list_sessions",
      plugin.name,
    ]);
    const call = (name, args = {}) =>
      request("tools/call", { name, arguments: args });
    const session = {
      title: "🌙",
      startDate: "2024-01-01",
      endDate: "2024-01-01",
      startTime: "10:00",
      endTime: "11:00",
    };
    assert.ok(
      (await call("add_session", { ...session, endTime: "09:00" })).isError,
    );
    assert.match(
      (await call("add_session", session)).content[0].text,
      /created successfully/,
    );
    assert.equal(sessions.length, 1);
    assert.equal(sessions[0].endedAt - sessions[0].startedAt, 3600000);
    assert.equal(
      JSON.parse((await call("list_sessions")).content[0].text)[0].title,
      "🌙",
    );
    assert.equal(
      (await call(plugin.name, { text: "Hi" })).content[0].text,
      "Hi",
    );
    subscription.write(
      JSON.stringify({ type: "plugin_tools_changed", tools: [] }) + "\n",
    );
    assert.equal((await next()).method, "notifications/tools/list_changed");
    assert.deepEqual(await names(), ["add_session", "list_sessions"]);
    subscription.destroy();
    assert.equal((await next()).method, "notifications/tools/list_changed");
    assert.ok((await names()).includes(plugin.name));
  },
);
