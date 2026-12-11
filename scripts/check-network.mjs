import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseHocon } from "../runtime/hocon.js";
import { AgentNetwork, validateNetwork } from "../runtime/kernel.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const readJson = async path => JSON.parse(await readFile(resolve(root, path), "utf8"));
const fail = message => { console.error("FAIL:", message); process.exitCode = 1; };
const manifest = await readJson("agent-manifest.json");
const entry = manifest.networks?.find(item => item.name === "briefbridge_network");
if (!entry) fail("agent-manifest.json must publish briefbridge_network.");
if (entry?.front_man !== "briefbridge_coordinator") fail("The network front_man does not match the coordinator.");
if (entry?.hocon !== "./briefbridge_network.network.json") fail("The manifest must point to the public network JSON.");

const networkJson = await readJson("briefbridge_network.network.json");
const hoconText = await readFile(resolve(root, "briefbridge_network.hocon"), "utf8");
const hoconConfig = parseHocon(hoconText);
if (JSON.stringify(hoconConfig, null, 2) + "\n" !== JSON.stringify(networkJson, null, 2) + "\n") {
  fail("The HOCON source and published JSON are out of sync.");
}
const network = new AgentNetwork(hoconConfig, entry?.name || "briefbridge_network");
const validation = validateNetwork(network);
for (const message of validation.errors) fail(`Open Agentic Web runtime validation: ${message}`);
if (network.findFrontMan() !== entry?.front_man) fail("The runtime resolves a different front agent than the manifest.");
const agents = new Map((network.config.tools || []).map(agent => [agent.name, agent]));
for (const agent of network.config.tools || []) {
  for (const tool of agent.tools || []) {
    if (typeof tool === "string" && !agents.has(tool) && !tool.startsWith("https://")) {
      fail(`Agent ${agent.name} references missing agent ${tool}.`);
    }
  }
  if (agent.demo_mode) fail(`Agent ${agent.name} must not use demo_mode.`);
}
const front = agents.get(entry?.front_man);
if (!front?.tools?.includes("brief_architect")) fail("The coordinator must be able to delegate to brief_architect.");
const specialist = agents.get("brief_architect");
const delegation = network.classifyTool("brief_architect");
if (delegation.kind !== "agent" || delegation.spec !== specialist) {
  fail("brief_architect must resolve as a local agent tool, not a missing, remote or plain text reference.");
}
if (!specialist?.function?.parameters?.required?.includes("request")) {
  fail("brief_architect must accept the coordinator's project context through a required request argument.");
}
if (!specialist?.instructions?.includes("Do not ask the visitor questions directly")) {
  fail("brief_architect must return clarification questions to the coordinator rather than addressing the visitor directly.");
}
if (!specialist?.instructions?.includes("assumptions") || !specialist?.instructions?.includes("open questions")) {
  fail("brief_architect must explicitly identify assumptions and open questions.");
}
const runnerSource = await readFile(resolve(root, "runtime/runner.js"), "utf8");
if (!/if \(entry\.kind === "agent"\)\s*\{\s*const result = await runAgent\(ctx, entry\.ref/.test(runnerSource)) {
  fail("The browser runtime must execute local agent tools through runAgent.");
}
for (const name of manifest.actions?.agentTools || []) {
  if (!front?.instructions?.includes(`website_${name}`)) fail(`Coordinator instructions do not mention website_${name}.`);
}
const renderConfig = await readFile(resolve(root, "render.yaml"), "utf8");
for (const [label, pattern] of [
  ["static hosting runtime", /runtime:\s*static/],
  ["main deployment branch", /branch:\s*main/],
  ["validation build", /buildCommand:\s*npm install && npm run check/],
  ["repository-root publish", /staticPublishPath:\s*\./],
  ["network rewrite", /source:\s*\/briefbridge_network[\s\S]*?destination:\s*\/briefbridge_network\.network\.json/]
]) {
  if (!pattern.test(renderConfig)) fail("Render must configure " + label + ".");
}
const staticRenderBlock = renderConfig.split("\n  - type: web")[0];
if (/^\s+plan:/m.test(staticRenderBlock)) {
  fail("Render static sites use the platform's default static-site plan; do not set a service plan.");
}
if (!/source:\s*\/share\/\*[\s\S]*?destination:\s*\/share\/index\.html/.test(renderConfig)) {
  fail("Render must rewrite share links to the read-only share page.");
}
for (const [label, pattern] of [
  ["free proof API service", /name:\s*briefbridge-proof-api[\s\S]*?plan:\s*free[\s\S]*?startCommand:\s*node server\.mjs/],
  ["free QuoteScout service", /name:\s*briefbridge-quotescout[\s\S]*?plan:\s*free[\s\S]*?startCommand:\s*node server\.mjs/]
]) {
  if (!pattern.test(renderConfig)) fail("Render must configure " + label + ".");
}
const renderHeaderBlocks = path => {
  const marker = "      - path: " + path;
  const blocks = [];
  let index = 0;
  while ((index = renderConfig.indexOf(marker, index)) >= 0) {
    const next = renderConfig.indexOf("\n      - path:", index + marker.length);
    blocks.push(renderConfig.slice(index, next < 0 ? renderConfig.length : next));
    index += marker.length;
  }
  return blocks;
};
const hasRenderHeader = (path, name, value) => renderHeaderBlocks(path).some(block =>
  block.includes("name: " + name) && block.includes("value: " + value)
);
for (const path of [
  "/agent-manifest.json",
  "/briefbridge_network.network.json",
  "/links.json",
  "/agent-mcp.json",
  "/.well-known/nsdeploy.json",
  "/.well-known/nsdeploy-agent.json"
]) {
  if (!hasRenderHeader(path, "Access-Control-Allow-Origin", "\"*\"")) {
    fail("Render must allow public CORS for " + path + ".");
  }
}
if (!hasRenderHeader("/*", "X-Content-Type-Options", "nosniff")) {
  fail("Render must apply X-Content-Type-Options globally.");
}
if (!hasRenderHeader("/runtime/sandbox-worker.js", "Content-Security-Policy", "\"default-src")) {
  fail("Render must apply the restrictive sandbox-worker CSP.");
}
const vercelConfig = await readJson("vercel.json");
const hasNetworkRewrite = (vercelConfig.rewrites || []).some(rule =>
  rule.source === "/briefbridge_network" && rule.destination === "/briefbridge_network.network.json"
);
if (!hasNetworkRewrite) fail("Vercel must resolve /briefbridge_network to the published network JSON.");
const headerRules = vercelConfig.headers || [];
const hasHeader = (source, key, value) => headerRules.some(rule =>
  rule.source === source && rule.headers?.some(header => header.key === key && header.value === value)
);
for (const path of [
  "/agent-manifest.json",
  "/briefbridge_network.network.json",
  "/links.json",
  "/agent-mcp.json",
  "/.well-known/nsdeploy.json",
  "/.well-known/nsdeploy-agent.json"
]) {
  if (!hasHeader(path, "Access-Control-Allow-Origin", "*")) {
    fail(`Vercel must allow public CORS for ${path}.`);
  }
}
if (!hasHeader("/(.*)", "X-Content-Type-Options", "nosniff")) {
  fail("Vercel must apply X-Content-Type-Options globally.");
}
if (!hasHeader("/runtime/sandbox-worker.js", "Content-Security-Policy", "default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'")) {
  fail("Vercel must apply the restrictive sandbox-worker CSP.");
}
if (manifest.llm_router?.base_url !== "https://api.otari.ai/api/v1") fail("The published default router should be hosted Mozilla Otari.");
// Providers retire published model IDs, so the network and settings must not
// hard-code one. Save and start picks a live published chat model instead.
if (networkJson.llm_config?.model_name) fail("The network must not hard-code a model; the visitor's provider setup chooses it.");
const runtimeUi = await readFile(resolve(root, "runtime/ui.js"), "utf8");
if (runtimeUi.includes("alibaba/qwen3.5-397b-a17b")) fail("The Otari settings preset must not use a retired default model.");
if (runtimeUi.includes("alibaba/qwen3.8-flash")) fail("The Otari preset must not use an unrelated provider's default model.");
if (!runtimeUi.includes("selectAutomaticChatModel")) fail("Save and start must pick a published chat model from the live router list.");
const modelSelection = await readFile(resolve(root, "runtime/model-selection.js"), "utf8");
if (!modelSelection.includes("NON_COMPLETION_MODEL_ID")) fail("Model selection must keep rejecting TTS and other non-chat models.");
if (!runtimeUi.includes("chatModelIds(catalog)")) fail("The Available models list must offer only suitable chat models.");
if (!runtimeUi.includes("checkChatModel(")) fail("Save and start and saved setups must reject non-chat models.");
if (!runtimeUi.includes("friendlyModelError(")) fail("A 402 pricing_required error must show a plain message.");
if (manifest.llm_router?.mock !== false) fail("The public network must not run in mock mode.");
if (manifest.deployment?.mode !== "static") fail("The deployment mode must be static.");
if (!manifest.actions?.module || !manifest.actions?.bridge) fail("The action module and bridge must be declared.");

for (const path of [
  "runtime/index.js", "runtime/engine.js", "runtime/runner.js",
  "runtime/sandbox-worker.js", "runtime/ui.js", "site-actions.js", "read-aloud.js",
  "site.js", "links.json", "agent-mcp.json", "bridge/action-bridge.html",
  "bridge/agent-manifest.json", ".well-known/nsdeploy.json",
  ".well-known/nsdeploy-agent.json", "proof/index.html", "proof/proof.js",
  "share/index.html", "share/share.js", "proof-api.js", "api/server.mjs",
  "partner-quote/agent-manifest.json", "partner-quote/quotescout_network.network.json",
  "partner-quote/site.js", "partner-quote/server.mjs"
]) {
  try { await readFile(resolve(root, path)); }
  catch { fail(`Required public file is missing: ${path}`); }
}

const publicLinks = await readJson("links.json");
if (!publicLinks.networks?.quotescout_network?.url?.includes("quotescout_network")) {
  fail("links.json must publish QuoteScout so other agents can find it.");
}
if (!publicLinks.networks?.quotescout_network?.manifest?.endsWith("/agent-manifest.json")) {
  fail("links.json must point to QuoteScout's agent manifest.");
}

if (process.exitCode) process.exit(process.exitCode);
console.log("BriefBridge network checks passed.");
console.log(`Network: ${entry.name}; front agent: ${entry.front_man}; agents: ${agents.size}`);
console.log(`Otari router: ${manifest.llm_router.base_url}; website actions: ${(manifest.actions.agentTools || []).join(", ")}`);