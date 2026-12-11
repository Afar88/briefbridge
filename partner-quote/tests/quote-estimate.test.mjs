import assert from "node:assert/strict";
import test from "node:test";
import { discoverBriefBridge } from "../discovery.js";
import { briefFromUnknown, estimateBrief, formatEstimate } from "../estimate.js";
import { extractShareId } from "../proof-api.js";

test("QuoteScout discovers BriefBridge through its manifest and published network", async () => {
  const calls = [];
  const fakeFetch = async url => {
    calls.push(url);
    if (url.endsWith("/agent-manifest.json")) {
      return { ok: true, json: async () => ({ networks: [{ name: "briefbridge_network", front_man: "briefbridge_coordinator", hocon: "./briefbridge_network.network.json" }] }) };
    }
    return { ok: true, json: async () => ({ tools: [{ name: "briefbridge_coordinator" }] }) };
  };
  const found = await discoverBriefBridge("https://briefbridge-bpxd.onrender.com", fakeFetch);
  assert.equal(found.networkUrl, "https://briefbridge-bpxd.onrender.com/briefbridge_network");
  assert.equal(found.definitionUrl, "https://briefbridge-bpxd.onrender.com/briefbridge_network.network.json");
  assert.deepEqual(calls, [
    "https://briefbridge-bpxd.onrender.com/agent-manifest.json",
    "https://briefbridge-bpxd.onrender.com/briefbridge_network.network.json",
  ]);
});

test("estimate is explicitly labelled and includes price, timeline and skills", () => {
  const output = formatEstimate({
    title: "Bakery website",
    projectType: "Web design",
    objective: "Increase online orders",
    deliverables: ["Five-page website", "Order form"],
  });
  assert.match(output, /rough, non-binding estimate/i);
  assert.match(output, /Price range\n\$[\d,]+–\$[\d,]+ USD/);
  assert.match(output, /Timeline estimate\n\d+–\d+ weeks/);
  assert.match(output, /Skills needed\n- /);
});

test("brief parser reads BriefBridge markdown headings", () => {
  const parsed = briefFromUnknown("# Bakery website\n## Objective\nIncrease orders\n## Deliverables\n- Website\n- Order form\n## Timeline\n4 weeks");
  assert.equal(parsed.title, "Bakery website");
  assert.equal(parsed.objective, "Increase orders");
  assert.deepEqual(parsed.deliverables, ["Website", "Order form"]);
});

test("share id extractor accepts BriefBridge share URLs", () => {
  assert.equal(extractShareId("https://briefbridge-bpxd.onrender.com/share/abcDEF_1234567890xy"), "abcDEF_1234567890xy");
  assert.equal(extractShareId("not a share link"), "");
});
test("reorder wording alone does not add payment integration skills", () => {
  const estimate = estimateBrief({
    title: "Inventory tracker",
    projectType: "Software / product",
    objective: "Track stock and supplier reorder needs",
    deliverables: ["Stock dashboard", "Supplier reorder list view"],
    constraints: ["Do not include point-of-sale payment integration in the first version"],
  });
  assert.equal(estimate.skillsNeeded.includes("Payments integrator"), false);
});
