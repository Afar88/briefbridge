import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { AgentNetwork, validateNetwork } from "../runtime/kernel.js";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const readJson = async path => JSON.parse(await readFile(resolve(root, path), "utf8"));
const readText = async path => readFile(resolve(root, path), "utf8");
const origin = "https://briefbridge-bpxd.onrender.com";
const peerUrl = `${origin}/briefbridge_network`;

const [manifest, networkJson, links, linkWellKnown, agentWellKnown, packageJson, html, siteSource, byokSource, llmSource, remoteSource, engineSource, render] = await Promise.all([
  readJson("agent-manifest.json"),
  readJson("quotescout_network.network.json"),
  readJson("links.json"),
  readJson(".well-known/nsdeploy.json"),
  readJson(".well-known/nsdeploy-agent.json"),
  readJson("package.json"),
  readText("index.html"),
  readText("site.js"),
  readText("runtime/byok.js"),
  readText("runtime/llm.js"),
  readText("runtime/remote.js"),
  readText("runtime/engine.js"),
  readText("render.yaml"),
]);

const entry = manifest.networks?.find(item => item.name === "quotescout_network");
assert.ok(entry, "manifest must publish quotescout_network");
assert.equal(entry.front_man, "quotescout_coordinator");
assert.equal(entry.hocon, "./quotescout_network.network.json");
assert.deepEqual(manifest.allowed_peers, [origin], "only BriefBridge may be called");
assert.equal(manifest.peer_policy?.mode, "closed");
assert.equal(manifest.llm_router?.base_url, "https://api.otari.ai/api/v1");
assert.equal(manifest.llm_router?.mock, false);
assert.equal(manifest.deployment?.direct_byok, true);
assert.equal(manifest.agent_mcp?.available, false);
assert.equal(manifest.actions, undefined, "QuoteScout must not expose BriefBridge page actions");

const net = new AgentNetwork(networkJson, entry.name);
assert.deepEqual(validateNetwork(net).errors, [], "Open Agentic Web network validation must pass");
assert.equal(net.findFrontMan(), entry.front_man);
assert.equal(net.classifyTool(peerUrl).kind, "remote", "BriefBridge must be a remote peer tool");
assert.equal(net.getAgentSpec(entry.front_man).tools[0], peerUrl);
assert.ok(net.config.link_labels?.[peerUrl], "consent card needs a partner label");
const instructions = net.getAgentSpec(entry.front_man).instructions;
assert.match(instructions, /rough, non-binding estimate/);
assert.match(instructions, /Price range, Timeline estimate, Skills needed/);
assert.match(instructions, /never send names, emails, phone numbers, passwords, payment details or API keys/i);

assert.equal(links.version, 1);
assert.deepEqual(links.networks?.quotescout_network, {});
assert.equal(linkWellKnown.protocol, "nsdeploy-link/v1");
assert.equal(linkWellKnown.exports?.[0]?.network, "quotescout_network");
assert.equal(linkWellKnown.exports?.[0]?.front_man, "quotescout_coordinator");
assert.equal(agentWellKnown.protocol, "nsdeploy-agent-mcp/v1");
assert.equal(agentWellKnown.available, false);
assert.equal(packageJson.type, "module");
assert.match(packageJson.scripts?.check || "", /quote|server|estimate/);

assert.ok(html.includes("quote-consent"), "visitor consent control is required");
assert.ok(html.includes("Finished brief or BriefBridge share link"), "brief input must accept share links");
assert.ok(html.includes("not a quote, contract or offer"), "estimate warning must be visible");
assert.match(siteSource, /discoverBriefBridge\(\)/, "QuoteScout must discover BriefBridge through its manifest");
assert.match(siteSource, /resultText\.textContent = text/, "estimate text must be shown safely");
assert.doesNotMatch(siteSource, /innerHTML/, "estimate output must not be rendered as HTML");
assert.match(siteSource, /recordPartnerSend/);

assert.match(byokSource, /localStorage\.setItem\(STORE_KEY, JSON\.stringify\(normalized\)\)/);
assert.match(llmSource, /Authorization: `Bearer \$\{this\.apiKey\}`/, "key must be sent in an Authorization header to the chosen router");
assert.ok(!llmSource.includes(origin), "the LLM client must not send provider credentials to BriefBridge");
assert.match(remoteSource, /const resp = await fetch\(url\)/, "remote network files are fetched from the browser");
assert.doesNotMatch(remoteSource, /method:\s*["']POST|Authorization\s*:/, "peer metadata fetches must not post visitor data or keys");
assert.match(engineSource, /Never send execution or a BYOK key to the peer/);

assert.match(render, /name: briefbridge-quotescout/);
assert.match(render, /runtime: node/);
assert.match(render, /plan: free/);
assert.match(render, /branch: main/);
assert.match(render, /autoDeploy: true/);
assert.match(render, /buildCommand: npm ci && npm run check/);
assert.match(render, /startCommand: node server\.mjs/);
assert.doesNotMatch(render, /envVars:/, "QuoteScout must not configure server-side keys or secrets");

const secretMaterial = [JSON.stringify(manifest), JSON.stringify(networkJson), html, siteSource, render].join("\n");
assert.doesNotMatch(secretMaterial, /(?:sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{20,}|xox[baprs]-[A-Za-z0-9-]{20,}|otk_[A-Za-z0-9_-]{20,}|rnd_[A-Za-z0-9_-]{20,})/, "no literal API credentials may be committed");

console.log("QuoteScout JSON, discovery, privacy and Render checks passed.");
console.log("Network: quotescout_network; front agent: quotescout_coordinator.");
