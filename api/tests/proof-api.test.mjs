import assert from "node:assert/strict";
import test from "node:test";
import { MemoryStore } from "../store.mjs";
import { createServer } from "../server.mjs";

const brief = {
  title: "Bakery website",
  client: "Test Bakery",
  projectType: "Web design",
  objective: "Increase online cake orders.",
  audience: "Local families and office workers.",
  deliverables: ["Five-page website", "Order form"],
  timeline: "4 weeks",
  budget: "To confirm",
};

async function startApi(store = new MemoryStore()) {
  await store.init();
  const server = createServer(store, { ...process.env, ALLOWED_ORIGINS: "http://test.local" });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  return { server, store, base };
}
async function close(server, store) {
  await new Promise(resolve => server.close(resolve));
  await store.close();
}
async function post(base, path, body, headers = {}) {
  return fetch(base + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "http://test.local", ...headers },
    body: JSON.stringify(body),
  });
}

test("share link create, read, and owner-only disable", async () => {
  const { server, store, base } = await startApi();
  try {
    const created = await post(base, "/api/shares", { brief, teamTest: true });
    assert.equal(created.status, 201);
    const share = await created.json();
    assert.match(share.id, /^[A-Za-z0-9_-]{20,}$/);
    assert.ok(share.ownerToken.length > 30);

    const read = await fetch(`${base}/api/shares/${share.id}`);
    assert.equal(read.status, 200);
    assert.equal((await read.json()).brief.title, "Bakery website");

    const wrong = await post(base, `/api/shares/${share.id}/disable`, { ownerToken: "wrong" });
    assert.equal(wrong.status, 403);
    const disabled = await post(base, `/api/shares/${share.id}/disable`, { ownerToken: share.ownerToken });
    assert.equal(disabled.status, 200);
    const after = await fetch(`${base}/api/shares/${share.id}`);
    assert.equal(after.status, 404);
  } finally { await close(server, store); }
});

test("proof opt-in is off by default and team tests never count as real use", async () => {
  const { server, store, base } = await startApi();
  try {
    assert.equal((await post(base, "/api/briefs", { brief })).status, 201);
    assert.equal((await post(base, "/api/briefs", { brief, publicOptIn: true })).status, 201);
    assert.equal((await post(base, "/api/briefs", { brief, publicOptIn: true, teamTest: true })).status, 201);
    assert.equal((await post(base, "/api/shares", { brief, teamTest: true })).status, 201);
    assert.equal((await post(base, "/api/partner-sends", { partner: "quotescout", teamTest: true })).status, 201);

    const response = await fetch(`${base}/api/proof`);
    assert.equal(response.status, 200);
    const proof = await response.json();
    assert.equal(proof.real.briefsMade, 2);
    assert.equal(proof.real.shared, 0);
    assert.equal(proof.real.sentToPartners, 0);
    assert.equal(proof.real.optedInBriefs.length, 1);
    assert.equal(proof.teamTests.count, 1);
    assert.equal(proof.teamTests.briefs[0].badge, "Team test");
  } finally { await close(server, store); }
});
