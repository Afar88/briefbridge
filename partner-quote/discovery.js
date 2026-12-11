export const BRIEFBRIDGE_ORIGIN = "https://briefbridge-bpxd.onrender.com";

function joinUrl(base, path) {
  return new URL(path, base.endsWith("/") ? base : base + "/").href;
}

export async function discoverBriefBridge(baseUrl = BRIEFBRIDGE_ORIGIN, fetchImpl = fetch) {
  const manifestUrl = joinUrl(baseUrl, "agent-manifest.json");
  const manifestResponse = await fetchImpl(manifestUrl, { cache: "no-store" });
  if (!manifestResponse.ok) throw new Error(`BriefBridge manifest returned HTTP ${manifestResponse.status}`);
  const manifest = await manifestResponse.json();
  const entry = (manifest.networks || []).find(item => item.name === "briefbridge_network");
  if (!entry) throw new Error("BriefBridge manifest does not publish briefbridge_network");
  if (!entry.hocon) throw new Error("briefbridge_network has no public network definition");
  const definitionUrl = joinUrl(baseUrl, entry.hocon);
  const definitionResponse = await fetchImpl(definitionUrl, { cache: "no-store" });
  if (!definitionResponse.ok) throw new Error(`briefbridge_network definition returned HTTP ${definitionResponse.status}`);
  const definition = await definitionResponse.json();
  if (!Array.isArray(definition.tools) || !definition.tools.some(tool => tool.name === entry.front_man)) {
    throw new Error("briefbridge_network definition does not contain its declared front agent");
  }
  return {
    origin: new URL(baseUrl).origin,
    manifestUrl,
    definitionUrl,
    networkUrl: joinUrl(baseUrl, "briefbridge_network"),
    frontMan: entry.front_man,
  };
}
