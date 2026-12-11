import http from "node:http";
import { readFile, realpath, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = await realpath(path.dirname(fileURLToPath(import.meta.url)));
const port = Number(process.env.PORT || 8082);
const mime = {".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".json":"application/json; charset=utf-8",".css":"text/css; charset=utf-8",".svg":"image/svg+xml",".png":"image/png",".jpg":"image/jpeg",".txt":"text/plain; charset=utf-8"};
const publicFiles = new Set(["/agent-manifest.json","/quotescout_network.network.json","/links.json","/.well-known/nsdeploy.json","/.well-known/nsdeploy-agent.json"]);

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", "http://localhost");
    if (url.pathname === "/health") {
      res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      res.end(JSON.stringify({ ok: true, service: "quotescout" }));
      return;
    }
    if (!["GET", "HEAD"].includes(req.method || "")) { res.writeHead(405, { Allow: "GET, HEAD" }); res.end("Method not allowed"); return; }
    let decoded = decodeURIComponent(url.pathname);
    if (decoded === "/quotescout_network") decoded = "/quotescout_network.network.json";
    const target = path.resolve(root, "." + decoded);
    if (target !== root && !target.startsWith(root + path.sep)) { res.writeHead(403); res.end("Forbidden"); return; }
    let file = target;
    try { if ((await stat(file)).isDirectory()) file = path.join(file, "index.html"); }
    catch { res.writeHead(404); res.end("Not found"); return; }
    const real = await realpath(file);
    if (real !== root && !real.startsWith(root + path.sep)) { res.writeHead(403); res.end("Forbidden"); return; }
    const headers = {
      "Content-Type": mime[path.extname(real)] || "application/octet-stream",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
    };
    if (publicFiles.has(decoded)) headers["Access-Control-Allow-Origin"] = "*";
    if (decoded === "/runtime/sandbox-worker.js") headers["Content-Security-Policy"] = "default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'";
    res.writeHead(200, headers);
    res.end(req.method === "HEAD" ? "" : await readFile(real));
  } catch (error) {
    res.writeHead(500); res.end("Server error"); console.error(error);
  }
});
server.listen(port, "0.0.0.0", () => console.log(`QuoteScout listening on ${port}`));
