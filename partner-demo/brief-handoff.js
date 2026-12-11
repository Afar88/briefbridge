import { REQUIRED_BRIEF_HEADINGS } from "./partner-result.js";

const BRIEFBRIDGE_URL = "https://briefbridge-bpxd.onrender.com";

function toBase64Url(value) {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(value) {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]+$/.test(value) || value.length > 20 * 1024) {
    throw new TypeError("Invalid brief data.");
  }
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - base64.length % 4) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

export function extractBriefSections(value) {
  const text = String(value ?? "");
  const sections = Object.fromEntries(REQUIRED_BRIEF_HEADINGS.map(name => [name, "Not specified"]));
  const names = REQUIRED_BRIEF_HEADINGS.map(name => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const headerPattern = new RegExp(
    "^\\s*(?:[-*•]\\s*)?(?:\\d+[.)]\\s*)?(?:#{1,6}\\s*)?(?:\\*\\*)?(" + names.join("|") + ")(?::)?(?:\\*\\*)?\\s*:?[ \\t]*(.*)$",
    "i",
  );
  let active = null;
  const collected = Object.fromEntries(REQUIRED_BRIEF_HEADINGS.map(name => [name, []]));
  for (const line of text.replace(/\r\n?/g, "\n").split("\n")) {
    const match = line.match(headerPattern);
    if (match) {
      active = REQUIRED_BRIEF_HEADINGS.find(name => name.toLowerCase() === match[1].toLowerCase());
      if (match[2]?.trim()) collected[active].push(match[2].trim());
    } else if (active && line.trim()) {
      collected[active].push(line);
    } else if (!line.trim() && active && collected[active].length && collected[active].at(-1) !== "") {
      collected[active].push("");
    }
  }
  let matched = 0;
  for (const name of REQUIRED_BRIEF_HEADINGS) {
    const result = collected[name].join("\n").trim();
    sections[name] = result || "Not specified";
    if (result) matched++;
  }
  if (!matched) return null;
  return sections;
}

export function encodeBriefHandoff(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new TypeError("A brief with nine sections is required.");
  }
  const sections = Object.fromEntries(REQUIRED_BRIEF_HEADINGS.map(name => [
    name,
    typeof value[name] === "string" && value[name].trim() ? value[name] : "Not specified",
  ]));
  return toBase64Url(JSON.stringify(sections));
}

export function makeBriefHandoffRef() {
  const bytes = new Uint8Array(18);
  globalThis.crypto?.getRandomValues?.(bytes);
  if (!bytes.some(Boolean)) return `ref${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`.replace(/[^A-Za-z0-9_-]/g, "x");
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function briefBridgeUrl(value, handoffRef = "") {
  // The reply always rides in the link: as structured sections when headings
  // are found, otherwise in full under Open questions so nothing is lost.
  const sections = extractBriefSections(value)
    || { ...Object.fromEntries(REQUIRED_BRIEF_HEADINGS.map(name => [name, "Not specified"])),
         "Open questions": String(value ?? "").trim() || "Not specified" };
  const ref = /^[A-Za-z0-9_-]{8,120}$/.test(handoffRef) ? `&ref=${handoffRef}` : "";
  const search = typeof globalThis.location?.search === "string" ? globalThis.location.search : "";
  const hash = typeof globalThis.location?.hash === "string" ? globalThis.location.hash : "";
  const teamTest = new URLSearchParams(search).get("team_test") === "1" || hash.includes("team_test=1");
  return BRIEFBRIDGE_URL + (teamTest ? "/?team_test=1" : "/") + "#brief=" + encodeBriefHandoff(sections) + ref;
}

export function briefBridgePeerText(event) {
  if (event?.type !== "agent.completed") return null;
  const source = event.source || {};
  if (source.network !== "briefbridge_network") return null;
  if (source.agent && source.agent !== "briefbridge_coordinator") return null;
  const text = typeof event.resultText === "string"
    ? event.resultText
    : typeof event.text === "string" ? event.text : "";
  return text.trim() ? text : null;
}
