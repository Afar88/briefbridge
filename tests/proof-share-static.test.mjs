import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("public proof opt-in checkbox exists and is off by default", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const match = html.match(/<input[^>]*id="proof-opt-in"[^>]*>/);
  assert.ok(match, "proof opt-in input missing");
  assert.equal(/\bchecked\b/i.test(match[0]), false, "proof opt-in must not be checked by default");
  assert.match(html, /Show this brief on the public proof page/);
});

test("save area explains anonymous counting and links to public proof", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.match(html, /Saved briefs are counted anonymously on our public proof page\./);
  assert.match(html, /<a class="proof-link" href="\/proof">See public proof<\/a>/);
  const pocket = await readFile(new URL("../pocket-style.js", import.meta.url), "utf8");
  assert.match(pocket, /\.fine-print:not\(\.optin-note\)/, "the required proof notice must stay visible in Pocket mode");
  assert.ok(html.indexOf('id="proof-opt-in"') < html.indexOf('Save brief'), "proof controls should appear before Save");
});

test("phone navigation wraps instead of running off the screen", async () => {
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  const media = css.match(/@media\(max-width:640px\)\{([\s\S]*?)\n\}/);
  assert.ok(media, "phone media query missing");
  assert.match(media[1], /\.topbar nav\{[^}]*flex-wrap:wrap/);
  assert.equal(/\.topbar nav\{[^}]*flex-wrap:nowrap/.test(media[1]), false);
  const pocketCss = await readFile(new URL("../pocket-style.css", import.meta.url), "utf8");
  assert.match(pocketCss, /\.topbar nav \{[^}]*display: flex !important/);
  assert.doesNotMatch(pocketCss, /\.topbar nav \{[^}]*display: none/);
});

test("proof page keeps real use and team tests in separate sections", async () => {
  const html = await readFile(new URL("../proof/index.html", import.meta.url), "utf8");
  assert.ok(html.indexOf('id="real-use-heading"') < html.indexOf('id="team-tests-heading"'));
  assert.match(html, /never includes seed, demo or team test data/i);
  assert.match(html, /Briefs created through ShopStart also count anonymously under Real use, marked as coming from ShopStart\./);
  assert.match(html, /id="real-shopstart"/);
  assert.match(html, /counted separately/i);
  assert.match(html, /Team test/);
});

test("render configuration rewrites unguessable share paths to the read-only page", async () => {
  const render = await readFile(new URL("../render.yaml", import.meta.url), "utf8");
  assert.match(render, /source: \/share\/\*/);
  assert.match(render, /destination: \/share\/index\.html/);
});
