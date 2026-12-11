export const BRIEFBRIDGE_API_BASE = "https://briefbridge-proof-api.onrender.com";
const TEAM_TEST_KEY = "briefbridge.teamTestMode.v1";

export function isTeamTestMode() {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get("team_test") === "1" || window.location.hash.includes("team_test=1")) sessionStorage.setItem(TEAM_TEST_KEY, "1");
    if (params.get("team_test") === "0") sessionStorage.removeItem(TEAM_TEST_KEY);
    return sessionStorage.getItem(TEAM_TEST_KEY) === "1";
  } catch { return false; }
}

async function request(path, options = {}) {
  const response = await fetch(BRIEFBRIDGE_API_BASE + path, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `BriefBridge proof service returned HTTP ${response.status}`);
  return data;
}

export function registerShopStartBriefForProof(brief, { clientRef = "", teamTest = isTeamTestMode() } = {}) {
  return request("/api/briefs", {
    method: "POST",
    body: JSON.stringify({
      brief,
      publicOptIn: false,
      teamTest: !!teamTest,
      source: "shopstart",
      clientRef,
    }),
  });
}
