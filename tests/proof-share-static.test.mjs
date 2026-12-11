import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("public proof opt-in checkbox exists and is off by default", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const match = html.match(/<input[^>]*id="proof-opt-in"[^>]*>/);
  assert.ok(match, "proof opt-in input missing");
  assert.equal(/\bchecked\b/i.test(match[0]), false, "proof opt-in must not be checked by default");
  assert.match(html, /Off by default/);
});

test("proof page keeps real use and team tests in separate sections", async () => {
  const html = await readFile(new URL("../proof/index.html", import.meta.url), "utf8");
  assert.ok(html.indexOf('id="real-use-heading"') < html.indexOf('id="team-tests-heading"'));
  assert.match(html, /never includes seed, demo or team test data/i);
  assert.match(html, /counted separately/i);
  assert.match(html, /Team test/);
});

test("render configuration rewrites unguessable share paths to the read-only page", async () => {
  const render = await readFile(new URL("../render.yaml", import.meta.url), "utf8");
  assert.match(render, /source: \/share\/\*/);
  assert.match(render, /destination: \/share\/index\.html/);
});
