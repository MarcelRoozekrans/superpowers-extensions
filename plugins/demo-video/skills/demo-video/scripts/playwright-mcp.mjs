#!/usr/bin/env node
/**
 * Starts the Playwright MCP server for the regression-test and demo-video plugins. Plain Node, no dependencies.
 * Each plugin ships its own copy of this file; playwright-mcp.test.mjs in demo-video keeps the copies equal.
 *
 * By default it runs `npx @playwright/mcp@latest --caps=testing` over stdio: stdio is passed through, signals
 * are forwarded and the exit code is the server's.
 *
 * Opt-in: with REGRESSION_TEST_PLAYWRIGHT_URL set to a Playwright MCP served over HTTP (`--port`), for example
 * http://127.0.0.1:17719/mcp, it starts no server. It relays the session's stdio to that shared server
 * instead, so a machine with many sessions runs one Playwright MCP and one browser. Each session gets its own
 * MCP session and so its own browser context; the relay ends that session when stdin closes.
 * The shared server must run with --caps=testing and --isolated: both plugins need the testing tools, and
 * without --isolated two sessions in one project share a browser profile and the second fails.
 */

import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import { pathToFileURL } from "node:url";

export const URL_VAR = "REGRESSION_TEST_PLAYWRIGHT_URL";
export const STDIO_COMMAND = ["npx", ["@playwright/mcp@latest", "--caps=testing"]];
const SIGNALS = ["SIGINT", "SIGTERM", "SIGHUP"];

/** Forwards a signal. On Windows npx runs under cmd.exe, and killing the shell would leave the server running, so the whole tree goes. */
export function stopTree(child, signal, platform = process.platform, taskkill = spawnSync) {
  if (!child?.pid) return;
  if (platform === "win32") taskkill("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
  else child.kill(signal);
}

/** Runs a stdio server with stdio passed through, signals forwarded and its exit code as ours. */
export function launch(command, args) {
  // On Windows `npx` is a .cmd shim that only runs through a shell.
  const child = spawn(command, args, { stdio: "inherit", shell: process.platform === "win32" && command === "npx" });
  for (const signal of SIGNALS) process.on(signal, () => stopTree(child, signal));
  child.on("error", (error) => {
    process.stderr.write(`playwright-mcp: could not start the Playwright MCP server: ${error.message}\n`);
    process.exit(1);
  });
  child.on("exit", (code, signal) => process.exit(code ?? (signal ? 1 : 0)));
  return child;
}

/** Splits a text/event-stream body into the data payloads of its events. As the SSE spec says, an event cut off by the end of the stream is dropped. */
export async function* sseData(body) {
  const decoder = new TextDecoder();
  let buffer = "";
  let data = [];
  for await (const chunk of body) {
    buffer += decoder.decode(chunk, { stream: true });
    let newline;
    while ((newline = buffer.search(/\r?\n/)) !== -1) {
      const line = buffer.slice(0, newline);
      buffer = buffer.slice(newline + (buffer[newline] === "\r" ? 2 : 1));
      if (line === "") {
        if (data.length) yield data.join("\n");
        data = [];
      } else if (line.startsWith("data:")) {
        data.push(line.slice(line[5] === " " ? 6 : 5));
      }
    }
  }
}

/**
 * Relays newline-delimited JSON-RPC between a stdio client and a streamable HTTP MCP server.
 * `write(line)` receives each server message as one JSON line. Returns { send, close }.
 */
export function createRelay(url, { write, log = (text) => process.stderr.write(text + "\n"), fetchImpl = fetch, closeTimeoutMs = 5000 }) {
  let sessionId;
  let protocolVersion;
  let initialize;
  // The session whose standalone GET stream is open, so a replacement session gets its own.
  let listeningFor;
  let closed = false;
  // Aborts a recovery that is still talking to the server once close has waited long enough.
  const shutdown = new AbortController();
  // Messages wait until initialize, or a recovery, has set the session id and protocol version they must carry.
  let opened = Promise.resolve();
  let recovering;
  // Set while the server has forgotten our session and no new one exists yet, so a failed recovery is retried.
  let lost = false;

  const headers = () => ({
    "content-type": "application/json",
    accept: "application/json, text/event-stream",
    ...(sessionId && { "mcp-session-id": sessionId }),
    ...(protocolVersion && { "mcp-protocol-version": protocolVersion }),
  });

  const emit = (message) => {
    if (message?.id !== undefined && message.id === initialize?.id && message.result?.protocolVersion) {
      protocolVersion = message.result.protocolVersion;
    }
    write(JSON.stringify(message));
  };

  async function forward(response) {
    const type = response.headers.get("content-type") ?? "";
    if (type.includes("text/event-stream")) {
      for await (const data of sseData(response.body)) {
        try {
          emit(JSON.parse(data));
        } catch {
          log(`playwright-mcp: dropped a non-JSON event from ${url}`);
        }
      }
    } else if (type.includes("application/json")) {
      const body = await response.json();
      for (const message of Array.isArray(body) ? body : [body]) emit(message);
    } else {
      await response.body?.cancel();
    }
  }

  /** Returns the response and the session the request carried, so a 404 can tell which session was lost. */
  async function post(message, signal) {
    const session = sessionId;
    const response = await fetchImpl(url, { method: "POST", headers: headers(), body: JSON.stringify(message), signal });
    return { response, session };
  }

  /** The standalone GET stream carries requests the server sends outside a POST, such as roots/list. */
  async function listen() {
    if (closed || !sessionId || listeningFor === sessionId) return;
    const session = sessionId;
    listeningFor = session;
    try {
      const response = await fetchImpl(url, { method: "GET", headers: { ...headers(), accept: "text/event-stream" } });
      if (response.ok) await forward(response);
      else await response.body?.cancel();
    } catch {
      // The server may not offer the stream; POST responses still carry everything tied to a request.
    } finally {
      if (listeningFor === session) listeningFor = undefined;
    }
  }

  /** A restarted server forgets our session: start a new one with the stored initialize. */
  async function reinitialize() {
    sessionId = undefined;
    lost = true;
    const { response } = await post(initialize, shutdown.signal);
    if (!response.ok) {
      await response.body?.cancel();
      throw new Error(`new session: HTTP ${response.status}`);
    }
    sessionId = response.headers.get("mcp-session-id") ?? undefined;
    lost = false;
    await response.body?.cancel();
    await (await post({ jsonrpc: "2.0", method: "notifications/initialized" }, shutdown.signal)).response.body?.cancel();
    void listen();
  }

  /**
   * Requests in flight during a restart all get 404. They share one recovery; a request whose session was
   * already replaced just retries with the new one.
   */
  function recover(lostSession) {
    if (recovering) return recovering;
    if (closed) return Promise.resolve();
    if (sessionId !== lostSession) return Promise.resolve();
    log(`playwright-mcp: ${url} lost the MCP session; starting a new one`);
    recovering = reinitialize().finally(() => (recovering = undefined));
    opened = recovering.catch(() => {});
    return recovering;
  }

  async function send(line) {
    let message;
    try {
      message = JSON.parse(line);
    } catch {
      log("playwright-mcp: dropped a non-JSON line from the client");
      return;
    }
    const isRequest = message.method !== undefined && message.id !== undefined;
    let release = () => {};
    if (message.method === "initialize") {
      initialize = message;
      opened = new Promise((resolve) => (release = resolve));
    } else {
      await opened;
    }
    try {
      // A recovery that failed earlier left no session: try again before sending.
      if (lost && initialize && message.method !== "initialize") await recover(undefined);
      let { response, session } = await post(message);
      if (response.status === 404 && session && initialize && message.method !== "initialize") {
        await response.body?.cancel();
        await recover(session);
        ({ response } = await post(message));
      }
      // Queued messages are released in finally, after forward() has read the negotiated protocol version.
      if (message.method === "initialize") sessionId = response.headers.get("mcp-session-id") ?? undefined;
      if (!response.ok) {
        const text = await response.text().catch(() => "");
        throw new Error(`HTTP ${response.status}${text ? `: ${text.slice(0, 200)}` : ""}`);
      }
      await forward(response);
      if (message.method === "notifications/initialized") void listen();
    } catch (error) {
      log(`playwright-mcp: shared Playwright MCP at ${url}: ${error.message}`);
      if (isRequest) {
        emit({
          jsonrpc: "2.0",
          id: message.id,
          error: { code: -32000, message: `shared Playwright MCP at ${url} failed: ${error.message}` },
        });
      }
    } finally {
      release();
    }
  }

  /** Ends the MCP session, so the shared server closes this session's browser context. */
  async function close() {
    closed = true;
    // A recovery still running would leave its new session behind: wait for it, then delete that one.
    // A stalled recovery is aborted after closeTimeoutMs, so shutdown always reaches the exit.
    if (recovering) {
      const deadline = setTimeout(() => shutdown.abort(), closeTimeoutMs);
      await recovering.catch(() => {});
      clearTimeout(deadline);
    }
    if (!sessionId) return;
    try {
      const response = await fetchImpl(url, { method: "DELETE", headers: headers(), signal: AbortSignal.timeout(5000) });
      await response.body?.cancel();
    } catch {
      // The server is gone or slow; its own idle timeout cleans up.
    }
  }

  return { send, close };
}

/** Reads stdin line by line into the relay; exits 0 once stdin ends and the session is closed. */
export function bridge(url) {
  const relay = createRelay(url, { write: (line) => process.stdout.write(line + "\n") });
  let buffer = "";
  let finishing = false;
  // The client is gone once stdin ends or a signal arrives, so open requests are not waited for.
  const finish = async (code) => {
    if (finishing) return;
    finishing = true;
    await relay.close();
    process.exit(code);
  };
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", (chunk) => {
    buffer += chunk;
    let newline;
    while ((newline = buffer.indexOf("\n")) !== -1) {
      const line = buffer.slice(0, newline).trim();
      buffer = buffer.slice(newline + 1);
      if (line) void relay.send(line);
    }
  });
  process.stdin.on("end", () => finish(0));
  for (const signal of SIGNALS) process.on(signal, () => finish(0));
}

export function main(env = process.env) {
  const url = env[URL_VAR]?.trim();
  if (url) bridge(url);
  else launch(...STDIO_COMMAND);
}

// Node resolves symlinks for the main module, so compare against the real path.
if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  main();
}
