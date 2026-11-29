import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

// partner-demo is published as its own static root, so it carries copies of the
// shared mascot files instead of ../ references (which escape the site root and
// 404 on Render). Keep the copies byte-identical to the root originals.
const dir = dirname(fileURLToPath(import.meta.url));
const demo = join(dir, "..");
const root = join(dir, "..", "..");

for (const name of ["pocket-style.js", "pocket-style.css"]) {
  test(`${name} copy matches the root original`, () => {
    assert.equal(
      readFileSync(join(demo, name), "utf8"),
      readFileSync(join(root, name), "utf8"),
      `${name} is duplicated for the standalone demo — update both copies together`,
    );
  });
}
