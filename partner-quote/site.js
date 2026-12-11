import { boot } from "./runtime/index.js";
import { briefBridgePeerText } from "./brief-handoff.js";
import { discoverBriefBridge } from "./discovery.js";
import { briefFromUnknown, formatEstimate } from "./estimate.js";
import { extractShareId, fetchSharedBrief, isTeamTestMode, recordPartnerSend } from "./proof-api.js";

const status = document.querySelector("#assistant-status");
const discoveryStatus = document.querySelector("#discovery-status");
const resultPanel = document.querySelector("#partner-result");
const resultText = document.querySelector("#partner-result-text");
const resultReceipt = document.querySelector("#partner-receipt");
const quoteInput = document.querySelector("#quote-input");
const quoteConsent = document.querySelector("#quote-consent");
const quoteStatus = document.querySelector("#quote-status");
const estimateButton = document.querySelector("#estimate-button");
let activeEngine = null;

function showEstimate(text, receipt = "") {
  if (!String(text || "").trim()) return;
  resultText.textContent = text;
  resultPanel.hidden = false;
  resultReceipt.hidden = !receipt;
  resultReceipt.textContent = receipt;
  resultPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function briefToText(brief) {
  const list = items => (Array.isArray(items) && items.length ? items.map(item => `- ${item}`).join("\n") : "- Not specified");
  return [
    `# ${brief.title || "Shared project brief"}`,
    brief.client ? `**Client:** ${brief.client}` : "",
    `**Project type:** ${brief.projectType || "Other"}`,
    "",
    "## Objective", brief.objective || "Not specified",
    "",
    "## Target audience", brief.audience || "Not specified",
    "",
    "## Scope", brief.scope || "Not specified",
    "",
    "## Deliverables", list(brief.deliverables),
    "",
    "## Timeline", brief.timeline || "Not specified",
    "",
    "## Budget", brief.budget || "Not specified",
    "",
    "## Assumptions", list(brief.assumptions),
    "",
    "## Open questions", list(brief.openQuestions),
  ].filter(line => line !== "").join("\n");
}

async function inputToBrief(raw) {
  const shareId = extractShareId(raw);
  if (shareId) {
    const shared = await fetchSharedBrief(shareId);
    return { brief: shared.brief, shareId };
  }
  const parsed = briefFromUnknown(raw);
  if (parsed?.brief && typeof parsed.brief === "object") return { brief: parsed.brief, shareId: "" };
  return { brief: parsed, shareId: "" };
}

async function runEstimate() {
  const raw = quoteInput.value.trim();
  if (!raw) {
    quoteStatus.textContent = "Paste a finished brief or share link first.";
    quoteStatus.className = "notice";
    return;
  }
  if (!quoteConsent.checked) {
    quoteStatus.textContent = "Tick the consent box before QuoteScout reads this brief.";
    quoteStatus.className = "notice";
    return;
  }
  estimateButton.disabled = true;
  quoteStatus.textContent = "Reading the brief and preparing the estimate…";
  quoteStatus.className = "notice";
  try {
    const { brief, shareId } = await inputToBrief(raw);
    const estimate = formatEstimate(brief);
    showEstimate(estimate, shareId ? `BriefBridge share ${shareId} · rough estimate` : "Pasted brief · rough estimate");
    quoteStatus.textContent = "Estimate ready. It is rough and non-binding.";
    quoteStatus.className = "notice success";
    recordPartnerSend({ partner: "quotescout", shareId, teamTest: isTeamTestMode() }).catch(() => {});
    const textForAgent = briefToText(briefFromUnknown(brief));
    if (!quoteInput.value.startsWith("#")) quoteInput.value = textForAgent;
  } catch (error) {
    quoteStatus.textContent = error.message || "The estimate could not be prepared.";
    quoteStatus.className = "notice";
  } finally {
    estimateButton.disabled = false;
  }
}
estimateButton.addEventListener("click", runEstimate);

function watchCompletedTurns(engine) {
  const original = engine.streamTurn.bind(engine);
  engine.streamTurn = (userText, ...rest) => {
    const stream = original(userText, ...rest);
    const wrapped = (async function* () {
      let completed = null;
      let peerReply = null;
      for await (const event of stream) {
        const peerText = briefBridgePeerText(event);
        if (peerText) peerReply = peerText;
        if (event?.type === "turn.completed") completed = event.result;
        yield event;
      }
      const text = completed?.text || "";
      if (/Estimate notice/i.test(text) && /Price range/i.test(text)) {
        showEstimate(text, "QuoteScout agent · rough estimate");
        recordPartnerSend({ partner: "quotescout", teamTest: isTeamTestMode() }).catch(() => {});
      } else if (peerReply && /Price range/i.test(peerReply)) {
        showEstimate(peerReply, "BriefBridge-normalized peer reply · rough estimate");
      }
    })();
    wrapped.steer = stream.steer;
    return wrapped;
  };
}

async function startQuoteScout() {
  const siteBase = new URL("./", import.meta.url).href;
  discoverBriefBridge().then(found => {
    discoveryStatus.textContent = `BriefBridge discovered through agent-manifest.json: ${found.networkUrl}`;
  }).catch(error => {
    discoveryStatus.textContent = error.message || "BriefBridge discovery is unavailable.";
  });
  try {
    const { engine } = await boot("#agent-app", {
      originUrl: siteBase,
      sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
    });
    activeEngine = engine;
    watchCompletedTurns(engine);
    status.textContent = engine.byokKey && engine.byokKey !== "demo"
      ? "Ready. Paste a finished brief and ask for an estimate."
      : "Add your AI key below for the agent, or use the estimate tool above.";
    const input = document.querySelector("#ns-input");
    if (input) {
      input.placeholder = "Paste a finished brief and ask: estimate price, timeline and skills";
      input.setAttribute("aria-label", "Paste a finished brief for a rough estimate");
    }
  } catch (error) {
    status.textContent = "The QuoteScout agent could not start. The estimate tool above still works.";
    console.error("QuoteScout runtime failed to start", error);
  }
}

startQuoteScout();
