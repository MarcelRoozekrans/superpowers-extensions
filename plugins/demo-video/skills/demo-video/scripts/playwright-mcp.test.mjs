import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const plugins = path.join(here, "../../../..");

test("demo-video's Playwright launcher is the same file as regression-test's, which its tests cover", () => {
  const ours = fs.readFileSync(path.join(here, "playwright-mcp.mjs"), "utf8");
  const theirs = fs.readFileSync(path.join(plugins, "regression-test/skills/regression-test/scripts/playwright-mcp.mjs"), "utf8");
  assert.equal(ours, theirs, "copy plugins/regression-test/skills/regression-test/scripts/playwright-mcp.mjs over this file");
});

test("plugin .mcp.json starts the launcher, so REGRESSION_TEST_PLAYWRIGHT_URL also reaches demo-video", () => {
  const mcp = JSON.parse(fs.readFileSync(path.join(here, "../../../.mcp.json"), "utf8"));
  assert.deepEqual(mcp, {
    playwright: { command: "node", args: ["${CLAUDE_PLUGIN_ROOT}/skills/demo-video/scripts/playwright-mcp.mjs"] },
  });
});
