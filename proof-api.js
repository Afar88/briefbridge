export const BRIEFBRIDGE_API_BASE = "https://briefbridge-proof-api.onrender.com";
const TEAM_TEST_KEY = "briefbridge.teamTestMode.v1";

export function proofApiBase() {
  try {
    const params = new URLSearchParams(window.location.search);
    const override = params.get("proof_api") || localStorage.getItem("briefbridge.proofApiBase");
    if (override && /^https?:\/\//.test(override)) return override.replace(/\/$/, "");
  } catch {}
  return BRIEFBRIDGE_API_BASE;
}

export function isTeamTestMode() {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get("team_test") === "1" || window.location.hash.includes("team_test=1")) {
      sessionStorage.setItem(TEAM_TEST_KEY, "1");
    }
    if (params.get("team_test") === "0") sessionStorage.removeItem(TEAM_TEST_KEY);
    return sessionStorage.getItem(TEAM_TEST_KEY) === "1";
  } catch { return false; }
}

async function request(path, options = {}) {
  const response = await fetch(proofApiBase() + path, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
  });
  let data = {};
  try { data = await response.json(); } catch {}
  if (!response.ok) throw new Error(data.error || `Proof service returned HTTP ${response.status}.`);
  return data;
}

export function registerBriefForProof(brief, { publicOptIn = false, teamTest = isTeamTestMode(), source = "briefbridge", clientRef = "" } = {}) {
  return request("/api/briefs", {
    method: "POST",
    body: JSON.stringify({ brief, publicOptIn: !!publicOptIn, teamTest: !!teamTest, source, clientRef }),
  });
}

export function createBriefShare(brief, { briefId = "", teamTest = isTeamTestMode() } = {}) {
  return request("/api/shares", {
    method: "POST",
    body: JSON.stringify({ brief, briefId, teamTest: !!teamTest }),
  });
}

export function disableBriefShare(shareId, ownerToken) {
  return request(`/api/shares/${encodeURIComponent(shareId)}/disable`, {
    method: "POST",
    body: JSON.stringify({ ownerToken }),
  });
}

export function recordPartnerSend({ partner = "quotescout", briefId = "", shareId = "", teamTest = isTeamTestMode() } = {}) {
  return request("/api/partner-sends", {
    method: "POST",
    body: JSON.stringify({ partner, briefId, shareId, teamTest: !!teamTest }),
  });
}

export function fetchProof() {
  return request("/api/proof");
}

export function fetchSharedBrief(shareId) {
  return request(`/api/shares/${encodeURIComponent(shareId)}`);
}

export function shareUrlFor(shareId, origin = window.location.origin) {
  return `${origin}/share/${encodeURIComponent(shareId)}`;
}
