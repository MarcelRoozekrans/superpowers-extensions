import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRelay, sseData, STDIO_COMMAND, stopTree, URL_VAR } from "./playwright-mcp.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const script = path.join(here, "playwright-mcp.mjs");
const URL = "http://127.0.0.1:17719/mcp";

const json = (body, headers = {}) =>
  new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json", ...headers } });
const sse = (events, headers = {}) =>
  new Response(events.map((e) => `event: message\ndata: ${JSON.stringify(e)}\n\n`).join(""), {
    status: 200,
    headers: { "content-type": "text/event-stream", ...headers },
  });

/** A fake fetch that answers from `handler` and records every call. */
function fakeServer(handler) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    const call = { url, method: init.method, headers: init.headers, body: init.body ? JSON.parse(init.body) : undefined };
    calls.push(call);
    return handler(call);
  };
  return { calls, fetchImpl };
}

function relayWith(handler) {
  const out = [];
  const logs = [];
  const server = fakeServer(handler);
  const relay = createRelay(URL, { write: (line) => out.push(JSON.parse(line)), log: (t) => logs.push(t), fetchImpl: server.fetchImpl });
  return { relay, out, logs, calls: server.calls };
}

const initialize = { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: { roots: {} } } };
const initResult = { jsonrpc: "2.0", id: 1, result: { protocolVersion: "2025-06-18", serverInfo: { name: "Playwright" } } };

test("plugin .mcp.json starts the launcher, which keeps today's stdio server as the default", () => {
  const mcp = JSON.parse(fs.readFileSync(path.join(here, "../../../.mcp.json"), "utf8"));
  assert.deepEqual(mcp, {
    playwright: { command: "node", args: ["${CLAUDE_PLUGIN_ROOT}/skills/regression-test/scripts/playwright-mcp.mjs"] },
  });
  assert.deepEqual(STDIO_COMMAND, ["npx", ["@playwright/mcp@latest", "--caps=testing"]]);
  assert.equal(URL_VAR, "REGRESSION_TEST_PLAYWRIGHT_URL");
});

test("sseData yields each event's data, joins multi-line data, accepts CRLF and drops a cut-off event", async () => {
  const body = ["event: message\r\ndata: {\"a\":\r\ndata: 1}\r\n\r\n", ": comment\n", "data: {\"b\":2}\n\ndata:{\"c\":3}"];
  const chunks = body.map((s) => new TextEncoder().encode(s));
  const events = [];
  for await (const data of sseData(chunks)) events.push(data);
  assert.deepEqual(events, ['{"a":\n1}', '{"b":2}']);
});

test("initialize stores the session id and protocol version and later requests send both", async () => {
  const { relay, out, calls } = relayWith(({ body, method }) => {
    if (method === "GET") return new Response(null, { status: 405 });
    if (body.method === "initialize") return json(initResult, { "mcp-session-id": "s1" });
    if (body.id === undefined) return new Response(null, { status: 202 });
    return sse([{ jsonrpc: "2.0", id: body.id, result: { tools: [] } }]);
  });
  await relay.send(JSON.stringify(initialize));
  await relay.send(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }));
  await relay.send(JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }));
  assert.deepEqual(out, [initResult, { jsonrpc: "2.0", id: 2, result: { tools: [] } }]);
  assert.equal(calls[0].headers["mcp-session-id"], undefined);
  assert.match(calls[0].headers.accept, /application\/json/);
  assert.match(calls[0].headers.accept, /text\/event-stream/);
  const last = calls.findLast((c) => c.method === "POST");
  assert.equal(last.headers["mcp-session-id"], "s1");
  assert.equal(last.headers["mcp-protocol-version"], "2025-06-18");
});

test("a message sent before initialize has answered waits for the session id", async () => {
  let answerInit;
  const { relay, calls } = relayWith(({ body, method }) => {
    if (method === "GET") return new Response(null, { status: 405 });
    if (body.method === "initialize") return new Promise((resolve) => (answerInit = () => resolve(json(initResult, { "mcp-session-id": "s1" }))));
    return new Response(null, { status: 202 });
  });
  const init = relay.send(JSON.stringify(initialize));
  const note = relay.send(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }));
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(calls.length, 1);
  answerInit();
  await Promise.all([init, note]);
  assert.equal(calls[1].body.method, "notifications/initialized");
  assert.equal(calls[1].headers["mcp-session-id"], "s1");
  assert.equal(calls[1].headers["mcp-protocol-version"], "2025-06-18");
});

test("server requests on a POST stream, such as roots/list, reach the client and its answer goes back", async () => {
  const rootsRequest = { jsonrpc: "2.0", id: 0, method: "roots/list" };
  const { relay, out, calls } = relayWith(({ body }) => {
    if (body.method === "tools/call") return sse([rootsRequest, { jsonrpc: "2.0", id: body.id, result: { content: [] } }]);
    return new Response(null, { status: 202 });
  });
  await relay.send(JSON.stringify({ jsonrpc: "2.0", id: 5, method: "tools/call", params: { name: "browser_take_screenshot" } }));
  assert.deepEqual(out, [rootsRequest, { jsonrpc: "2.0", id: 5, result: { content: [] } }]);
  await relay.send(JSON.stringify({ jsonrpc: "2.0", id: 0, result: { roots: [] } }));
  assert.deepEqual(calls.at(-1).body, { jsonrpc: "2.0", id: 0, result: { roots: [] } });
  assert.equal(out.length, 2);
});

test("the standalone GET stream opens after initialized and its messages reach the client", async () => {
  const { relay, out, calls } = relayWith(({ body, method }) => {
    if (method === "GET") return sse([{ jsonrpc: "2.0", id: 7, method: "roots/list" }]);
    if (body.method === "initialize") return json(initResult, { "mcp-session-id": "s1" });
    return new Response(null, { status: 202 });
  });
  await relay.send(JSON.stringify(initialize));
  await relay.send(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }));
  await new Promise((resolve) => setImmediate(resolve));
  const get = calls.find((c) => c.method === "GET");
  assert.equal(get.headers["mcp-session-id"], "s1");
  assert.equal(get.headers.accept, "text/event-stream");
  assert.deepEqual(out.at(-1), { jsonrpc: "2.0", id: 7, method: "roots/list" });
});

test("a failed request gets a JSON-RPC error with its id, so the client never waits forever", async () => {
  const { relay, out, logs } = relayWith(() => new Response("boom", { status: 500 }));
  await relay.send(JSON.stringify({ jsonrpc: "2.0", id: 9, method: "tools/list" }));
  assert.equal(out.length, 1);
  assert.equal(out[0].id, 9);
  assert.equal(out[0].error.code, -32000);
  assert.match(out[0].error.message, /HTTP 500: boom/);
  assert.equal(logs.length, 1);
});

test("an unreachable server gives the same error, and a failed notification writes nothing", async () => {
  const { relay, out } = relayWith(() => {
    throw new TypeError("fetch failed");
  });
  await relay.send(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }));
  assert.equal(out.length, 0);
  await relay.send(JSON.stringify({ jsonrpc: "2.0", id: 3, method: "tools/list" }));
  assert.match(out[0].error.message, /fetch failed/);
});

test("after a server restart a 404 starts a new session with the stored initialize and retries once", async () => {
  let restarted = false;
  const { relay, out, calls } = relayWith(({ body, method, headers }) => {
    if (method === "GET") return new Response(null, { status: 405 });
    if (body.method === "initialize") return json(initResult, { "mcp-session-id": restarted ? "s2" : "s1" });
    if (headers["mcp-session-id"] === "s1" && restarted) return new Response(null, { status: 404 });
    if (body.id === undefined) return new Response(null, { status: 202 });
    return json({ jsonrpc: "2.0", id: body.id, result: { ok: headers["mcp-session-id"] } });
  });
  await relay.send(JSON.stringify(initialize));
  restarted = true;
  await relay.send(JSON.stringify({ jsonrpc: "2.0", id: 4, method: "tools/list" }));
  assert.deepEqual(out.at(-1), { jsonrpc: "2.0", id: 4, result: { ok: "s2" } });
  // The new session's initialize answer is not passed to the client, which already has one.
  assert.equal(out.filter((m) => m.id === 1).length, 1);
  assert.deepEqual(
    calls.filter((c) => c.method === "POST").map((c) => c.body.method ?? c.body.id),
    ["initialize", "tools/list", "initialize", "notifications/initialized", "tools/list"],
  );
});

test("requests in flight during a restart share one new session, which gets its own GET stream", async () => {
  let restarted = false;
  let sessions = 0;
  const { relay, out, calls } = relayWith(({ body, method, headers }) => {
    if (method === "GET") return new Response(null, { status: 405 });
    if (body.method === "initialize") return json(initResult, { "mcp-session-id": `s${++sessions}` });
    if (headers["mcp-session-id"] === "s1" && restarted) return new Response(null, { status: 404 });
    if (body.id === undefined) return new Response(null, { status: 202 });
    return json({ jsonrpc: "2.0", id: body.id, result: { session: headers["mcp-session-id"] } });
  });
  await relay.send(JSON.stringify(initialize));
  await relay.send(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }));
  restarted = true;
  await Promise.all([4, 5, 6].map((id) => relay.send(JSON.stringify({ jsonrpc: "2.0", id, method: "tools/list" }))));
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(sessions, 2);
  for (const id of [4, 5, 6]) assert.deepEqual(out.find((m) => m.id === id).result, { session: "s2" });
  const gets = calls.filter((c) => c.method === "GET").map((c) => c.headers["mcp-session-id"]);
  assert.deepEqual(gets, ["s1", "s2"]);
});

test("a recovery that fails is tried again by the next request", async () => {
  let restarted = false;
  let failInit = false;
  let sessions = 0;
  const { relay, out } = relayWith(({ body, method, headers }) => {
    if (method === "GET") return new Response(null, { status: 405 });
    if (body.method === "initialize") {
      if (failInit) return new Response("starting", { status: 503 });
      return json(initResult, { "mcp-session-id": `s${++sessions}` });
    }
    if (headers["mcp-session-id"] === "s1" && restarted) return new Response(null, { status: 404 });
    if (body.id === undefined) return new Response(null, { status: 202 });
    return json({ jsonrpc: "2.0", id: body.id, result: { session: headers["mcp-session-id"] } });
  });
  await relay.send(JSON.stringify(initialize));
  restarted = true;
  failInit = true;
  await relay.send(JSON.stringify({ jsonrpc: "2.0", id: 4, method: "tools/list" }));
  assert.ok(out.find((m) => m.id === 4).error);
  failInit = false;
  await relay.send(JSON.stringify({ jsonrpc: "2.0", id: 5, method: "tools/list" }));
  assert.deepEqual(out.find((m) => m.id === 5).result, { session: "s2" });
});

test("no new session is started once close has begun", async () => {
  let restarted = false;
  let inits = 0;
  const { relay, calls } = relayWith(({ body, method, headers }) => {
    if (method === "GET") return new Response(null, { status: 405 });
    if (method === "DELETE") return new Response(null, { status: 200 });
    if (body.method === "initialize") return json(initResult, { "mcp-session-id": `s${++inits}` });
    if (headers["mcp-session-id"] === "s1" && restarted) return new Response(null, { status: 404 });
    return new Response(null, { status: 202 });
  });
  await relay.send(JSON.stringify(initialize));
  restarted = true;
  const closing = relay.close();
  await relay.send(JSON.stringify({ jsonrpc: "2.0", id: 6, method: "tools/list" }));
  await closing;
  assert.equal(inits, 1);
  assert.deepEqual(calls.filter((c) => c.method === "DELETE").map((c) => c.headers["mcp-session-id"]), ["s1"]);
});

test("close aborts a recovery that stalls, so shutdown still finishes", async () => {
  let restarted = false;
  const calls = [];
  const out = [];
  const fetchImpl = async (url, { method, headers, body, signal }) => {
    const parsed = body ? JSON.parse(body) : undefined;
    calls.push({ method, headers, body: parsed });
    if (method === "GET") return new Response(null, { status: 405 });
    if (method === "DELETE") return new Response(null, { status: 200 });
    if (parsed.method === "initialize" && restarted) {
      return new Promise((_, reject) => signal.addEventListener("abort", () => reject(new Error("aborted"))));
    }
    if (parsed.method === "initialize") return json(initResult, { "mcp-session-id": "s1" });
    if (restarted) return new Response(null, { status: 404 });
    return new Response(null, { status: 202 });
  };
  const relay = createRelay("http://x/mcp", { write: (l) => out.push(JSON.parse(l)), log: () => {}, fetchImpl, closeTimeoutMs: 50 });
  await relay.send(JSON.stringify(initialize));
  restarted = true;
  const sending = relay.send(JSON.stringify({ jsonrpc: "2.0", id: 7, method: "tools/list" }));
  await new Promise((resolve) => setTimeout(resolve, 10));
  await relay.close();
  await sending;
  assert.ok(out.find((m) => m.id === 7).error);
});

test("close ends the MCP session, so the shared server closes this session's browser context", async () => {
  const { relay, calls } = relayWith(({ body }) => (body?.method === "initialize" ? json(initResult, { "mcp-session-id": "s1" }) : new Response(null, { status: 202 })));
  await relay.send(JSON.stringify(initialize));
  await relay.close();
  assert.equal(calls.at(-1).method, "DELETE");
  assert.equal(calls.at(-1).headers["mcp-session-id"], "s1");
});

test("close without a session sends nothing", async () => {
  const { relay, calls } = relayWith(() => new Response(null, { status: 202 }));
  await relay.close();
  assert.equal(calls.length, 0);
});

test("with the opt-in set, the launcher relays to the URL and exits 0 when stdin ends", async () => {
  const child = spawn(process.execPath, [script], {
    env: { ...process.env, [URL_VAR]: "http://127.0.0.1:9/mcp" },
    stdio: ["pipe", "pipe", "pipe"],
  });
  let out = "";
  child.stdout.on("data", (d) => (out += d));
  child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }) + "\n");
  while (!out.includes("\n")) await new Promise((resolve) => setTimeout(resolve, 20));
  child.stdin.end();
  const code = await new Promise((resolve) => child.on("close", resolve));
  const reply = JSON.parse(out.trim());
  assert.equal(reply.id, 1);
  assert.match(reply.error.message, /127\.0\.0\.1:9/);
  assert.equal(code, 0);
});

test("launch passes stdio through and exits with the server's exit code", async () => {
  const server = "process.stdin.on('data', d => process.stdout.write('echo:' + d)); process.stdin.on('end', () => process.exit(3));";
  const launcherUrl = pathToFileURL(script).href;
  const child = spawn(process.execPath, [
    "-e",
    `import(${JSON.stringify(launcherUrl)}).then(m => m.launch(${JSON.stringify(process.execPath)}, ["-e", ${JSON.stringify(server)}]))`,
  ]);
  let out = "";
  child.stdout.on("data", (d) => (out += d));
  child.stdin.end("ping");
  const code = await new Promise((resolve) => child.on("close", resolve));
  assert.equal(out, "echo:ping");
  assert.equal(code, 3);
});

test("stopTree ends the whole npx tree on Windows and signals the child elsewhere", () => {
  const calls = [];
  const child = { pid: 42, kill: (signal) => calls.push(["kill", signal]) };
  stopTree(child, "SIGTERM", "win32", (...args) => calls.push(["taskkill", ...args.slice(0, 2)]));
  stopTree(child, "SIGTERM", "linux");
  stopTree(undefined, "SIGTERM", "linux");
  assert.deepEqual(calls, [
    ["taskkill", "taskkill", ["/pid", "42", "/T", "/F"]],
    ["kill", "SIGTERM"],
  ]);
});
