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
export function extractShareId(value) {
  const text = String(value || "").trim();
  const match = text.match(/\/share\/([A-Za-z0-9_-]{8,120})/) || text.match(/^([A-Za-z0-9_-]{20,120})$/);
  return match ? match[1] : "";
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
export function fetchSharedBrief(shareId) {
  return request(`/api/shares/${encodeURIComponent(shareId)}`);
}
export function recordPartnerSend({ partner = "quotescout", shareId = "", teamTest = isTeamTestMode() } = {}) {
  return request("/api/partner-sends", {
    method: "POST",
    body: JSON.stringify({ partner, shareId, teamTest: !!teamTest }),
  });
}
