import http from "node:http";
import { createStore } from "./store.mjs";
import { publicBrief, validateBrief } from "./validation.mjs";

const DEFAULT_ORIGINS = [
  "https://briefbridge-bpxd.onrender.com",
  "https://shopstart-c1sc.onrender.com",
  "https://briefbridge-quotescout.onrender.com",
  "http://localhost:8080",
  "http://127.0.0.1:8080",
  "http://localhost:8081",
  "http://127.0.0.1:8081",
];
const JSON_TYPE = { "Content-Type": "application/json; charset=utf-8" };
const mutationBuckets = new Map();

function allowedOrigins(env = process.env) {
  return new Set(String(env.ALLOWED_ORIGINS || DEFAULT_ORIGINS.join(",")).split(",").map(v => v.trim()).filter(Boolean));
}
function corsHeaders(req, publicRead = false, env = process.env) {
  const origin = req.headers.origin || "";
  const headers = {
    "Vary": "Origin",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-store",
  };
  if (publicRead) headers["Access-Control-Allow-Origin"] = "*";
  else if (origin && allowedOrigins(env).has(origin)) headers["Access-Control-Allow-Origin"] = origin;
  if (req.method === "OPTIONS") {
    headers["Access-Control-Allow-Methods"] = "GET,POST,OPTIONS";
    headers["Access-Control-Allow-Headers"] = "Content-Type,Authorization";
    headers["Access-Control-Max-Age"] = "600";
  }
  return headers;
}
function send(res, status, body, headers = {}) {
  res.writeHead(status, { ...JSON_TYPE, ...headers });
  res.end(JSON.stringify(body));
}
async function readJson(req, limit = 65536) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw Object.assign(new Error("request too large"), { status: 413 });
    chunks.push(chunk);
  }
  if (!size) return {};
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); }
  catch { throw Object.assign(new Error("invalid JSON"), { status: 400 }); }
}
function rateLimited(req) {
  const key = req.headers["cf-connecting-ip"] || req.headers["x-forwarded-for"]?.split(",")[0]?.trim() || req.socket.remoteAddress || "unknown";
  const now = Date.now();
  const bucket = mutationBuckets.get(key) || { start: now, count: 0 };
  if (now - bucket.start > 60_000) { bucket.start = now; bucket.count = 0; }
  bucket.count += 1;
  mutationBuckets.set(key, bucket);
  return bucket.count > 60;
}
const bool = value => value === true;
const idOrNull = value => typeof value === "string" && /^[A-Za-z0-9_-]{8,120}$/.test(value) ? value : null;
const clientRefOrNull = value => typeof value === "string" && /^[A-Za-z0-9_-]{8,120}$/.test(value) ? value : null;
const uuidOrNull = value => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value) ? value : null;

export function createServer(store, env = process.env) {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url || "/", "http://localhost");
    const publicRead = req.method === "GET" && (url.pathname === "/api/proof" || url.pathname.startsWith("/api/shares/") || url.pathname === "/api/health");
    const headers = corsHeaders(req, publicRead, env);
    try {
      if (req.method === "OPTIONS") { res.writeHead(204, headers); res.end(); return; }
      if (req.method === "GET" && url.pathname === "/api/health") {
        send(res, 200, { ok: true, storage: store.mode }, headers); return;
      }
      if (req.method === "GET" && url.pathname === "/api/proof") {
        const proof = await store.proof();
        send(res, 200, {
          real: {
            briefsMade: proof.real.briefsMade,
            shared: proof.real.shared,
            sentToPartners: proof.real.sentToPartners,
            shopstartBriefs: proof.real.shopstartBriefs,
            optedInBriefs: proof.real.optedInBriefs.map(publicBrief),
          },
          teamTests: {
            count: proof.teamTests.count,
            briefs: proof.teamTests.briefs.map(row => ({ ...publicBrief(row), badge: "Team test" })),
          },
        }, headers); return;
      }
      const shareMatch = url.pathname.match(/^\/api\/shares\/([A-Za-z0-9_-]{8,120})(\/disable)?$/);
      if (req.method === "GET" && shareMatch && !shareMatch[2]) {
        const row = await store.getShare(shareMatch[1]);
        if (!row) { send(res, 404, { error: "This shared brief is unavailable or has been switched off." }, headers); return; }
        send(res, 200, {
          id: row.id,
          createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
          brief: row.brief,
        }, headers); return;
      }
      if (!["POST"].includes(req.method || "")) { send(res, 405, { error: "method not allowed" }, headers); return; }
      if (rateLimited(req)) { send(res, 429, { error: "too many requests" }, headers); return; }
      const body = await readJson(req);
      if (url.pathname === "/api/briefs") {
        const checked = validateBrief(body.brief);
        if (!checked.ok) { send(res, 400, { error: checked.reason }, headers); return; }
        const source = String(body.source || "briefbridge").trim().toLowerCase();
        if (!["briefbridge", "shopstart"].includes(source)) { send(res, 400, { error: "valid brief source required" }, headers); return; }
        if (body.clientRef != null && body.clientRef !== "" && !clientRefOrNull(body.clientRef)) { send(res, 400, { error: "valid clientRef required" }, headers); return; }
        const row = await store.createBrief({
          brief: checked.brief,
          publicOptIn: bool(body.publicOptIn),
          teamTest: bool(body.teamTest),
          source,
          clientRef: clientRefOrNull(body.clientRef) || "",
        });
        send(res, row.deduplicated ? 200 : 201, { id: row.id, createdAt: row.created_at, teamTest: bool(body.teamTest), deduplicated: !!row.deduplicated }, headers); return;
      }
      if (url.pathname === "/api/shares") {
        const checked = validateBrief(body.brief);
        if (!checked.ok) { send(res, 400, { error: checked.reason }, headers); return; }
        const row = await store.createShare({
          brief: checked.brief,
          briefId: uuidOrNull(body.briefId),
          teamTest: bool(body.teamTest),
        });
        send(res, 201, { id: row.id, ownerToken: row.ownerToken, createdAt: row.created_at }, headers); return;
      }
      if (shareMatch?.[2] === "/disable") {
        const auth = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
        const token = auth || String(body.ownerToken || "");
        if (!token) { send(res, 401, { error: "owner token required" }, headers); return; }
        const ok = await store.disableShare(shareMatch[1], token);
        send(res, ok ? 200 : 403, ok ? { ok: true, disabled: true } : { error: "invalid owner token or share already disabled" }, headers); return;
      }
      if (url.pathname === "/api/partner-sends") {
        const partner = String(body.partner || "").trim().slice(0, 80).toLowerCase();
        if (!/^[a-z][a-z0-9_-]{1,79}$/.test(partner)) { send(res, 400, { error: "valid partner required" }, headers); return; }
        await store.recordPartnerSend({
          partner,
          briefId: uuidOrNull(body.briefId),
          shareId: idOrNull(body.shareId),
          teamTest: bool(body.teamTest),
        });
        send(res, 201, { ok: true }, headers); return;
      }
      send(res, 404, { error: "not found" }, headers);
    } catch (error) {
      const status = error.status || 500;
      send(res, status, { error: status === 500 ? "server error" : error.message }, headers);
      if (status === 500) console.error(error);
    }
  });
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], "file:").href) {
  const store = createStore(process.env);
  await store.init();
  const server = createServer(store, process.env);
  const port = Number(process.env.PORT || 8081);
  server.listen(port, "0.0.0.0", () => console.log(`BriefBridge proof API listening on ${port} (${store.mode})`));
  process.on("SIGTERM", async () => { server.close(); await store.close(); process.exit(0); });
}
