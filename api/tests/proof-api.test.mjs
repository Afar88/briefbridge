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

test("real briefs count anonymously by default while text stays opt-in and team tests separate", async () => {
  const { server, store, base } = await startApi();
  try {
    const anonymousBrief = { ...brief, title: "Anonymous counted brief" };
    const optedInBrief = { ...brief, title: "Public opted-in brief" };
    const shopstartBrief = { ...brief, title: "ShopStart anonymous brief" };
    assert.equal((await post(base, "/api/briefs", { brief: anonymousBrief })).status, 201);
    assert.equal((await post(base, "/api/briefs", { brief: optedInBrief, publicOptIn: true })).status, 201);
    const shopstartFirst = await post(base, "/api/briefs", { brief: shopstartBrief, source: "shopstart", clientRef: "shopstartRef123" });
    const shopstartDuplicate = await post(base, "/api/briefs", { brief: shopstartBrief, source: "shopstart", clientRef: "shopstartRef123" });
    assert.equal(shopstartFirst.status, 201);
    assert.equal(shopstartDuplicate.status, 200);
    assert.equal((await shopstartDuplicate.json()).deduplicated, true);
    const shopstartOptIn = await post(base, "/api/briefs", { brief: { ...shopstartBrief, title: "ShopStart owner opted in" }, publicOptIn: true, source: "shopstart", clientRef: "shopstartRef123" });
    assert.equal(shopstartOptIn.status, 200);
    assert.equal((await post(base, "/api/briefs", { brief, publicOptIn: true, teamTest: true, source: "shopstart" })).status, 201);
    assert.equal((await post(base, "/api/shares", { brief, teamTest: true })).status, 201);
    assert.equal((await post(base, "/api/partner-sends", { partner: "quotescout", teamTest: true })).status, 201);

    const response = await fetch(`${base}/api/proof`);
    assert.equal(response.status, 200);
    const proof = await response.json();
    assert.equal(proof.real.briefsMade, 3);
    assert.equal(proof.real.shared, 0);
    assert.equal(proof.real.sentToPartners, 0);
    assert.equal(proof.real.shopstartBriefs, 1);
    assert.equal(proof.real.optedInBriefs.length, 2);
    assert.deepEqual(proof.real.optedInBriefs.map(row => row.title).sort(), ["Public opted-in brief", "ShopStart owner opted in"]);
    assert.equal(proof.real.optedInBriefs.some(row => row.title === "Anonymous counted brief"), false);
    assert.equal(proof.teamTests.count, 1);
    assert.equal(proof.teamTests.briefs[0].badge, "Team test");
  } finally { await close(server, store); }
});

test("unknown brief sources are rejected instead of polluting proof labels", async () => {
  const { server, store, base } = await startApi();
  try {
    const response = await post(base, "/api/briefs", { brief, source: "unknown-partner" });
    assert.equal(response.status, 400);
    assert.match((await response.json()).error, /source/);
    const badRef = await post(base, "/api/briefs", { brief, source: "shopstart", clientRef: "bad+ref" });
    assert.equal(badRef.status, 400);
  } finally { await close(server, store); }
});
