// 07 Tools · LineArt — CORS proxy for Docker (same rules as ../worker.js).
// No dependencies: Node 18+ only. Listens on PORT (default 8787), plain HTTP —
// put it behind your HTTPS reverse proxy (the page is https, so the proxy must be too).
//
//   GET/POST /?u=<https url>   → forwards to the allowed API host, adds CORS headers
//   GET /health                → "ok"
//
// Keys travel in the request headers and are never logged or stored.
import http from "node:http";
import { Readable } from "node:stream";

const PORT = +process.env.PORT || 8787;
const HOST = process.env.HOST || "0.0.0.0";   // 127.0.0.1 = only a local reverse proxy can reach it
const HOSTS = [
  /^ark\.[a-z0-9-]+\.volces\.com$/,
  /^([a-z0-9-]+\.)*bfl\.ai$/,
  /^generativelanguage\.googleapis\.com$/,
];
// extra page origins can be added with ORIGINS="https://a.com,https://b.com"
const ORIGINS = [
  "https://tools.07s.link",
  "https://openc2023.github.io",
  "null",                                    // the .html opened from disk
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/,
  ...(process.env.ORIGINS || "").split(",").map(s => s.trim()).filter(Boolean),
];
const PASS = ["authorization", "content-type", "accept", "x-key", "x-goog-api-key"];
const MAX_BODY = 80 * 1024 * 1024;           // several base64 images fit easily
const TIMEOUT = 5 * 60 * 1000;

const okOrigin = o => ORIGINS.some(x => (typeof x === "string" ? x === o : x.test(o)));

function send(res, code, text, cors) {
  res.writeHead(code, { ...cors, "content-type": "text/plain; charset=utf-8" });
  res.end(text);
}

http.createServer(async (req, res) => {
  const origin = req.headers.origin || "";
  const cors = {
    "access-control-allow-origin": okOrigin(origin) ? origin : "https://tools.07s.link",
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": PASS.join(", "),
    "access-control-max-age": "86400",
    "vary": "Origin",
  };
  const url = new URL(req.url, "http://x");
  if (url.pathname === "/health") return send(res, 200, "ok", cors);
  if (req.method === "GET" && !url.searchParams.has("u"))
    return send(res, 200, "LineArt proxy is running. Put this address into LineArt → 高级：跨域代理. (/health → ok)", cors);
  if (req.method === "OPTIONS") { res.writeHead(204, cors); return res.end(); }
  if (!okOrigin(origin)) return send(res, 403, "origin not allowed", cors);
  if (req.method !== "GET" && req.method !== "POST") return send(res, 405, "method not allowed", cors);

  let target;
  try { target = new URL(url.searchParams.get("u")); }
  catch { return send(res, 400, "missing ?u=<https url>", cors); }
  if (target.protocol !== "https:" || !HOSTS.some(h => h.test(target.hostname)))
    return send(res, 403, "host not allowed", cors);

  let body;
  if (req.method === "POST") {
    const chunks = []; let size = 0;
    for await (const c of req) {
      size += c.length;
      if (size > MAX_BODY) return send(res, 413, "request too large", cors);
      chunks.push(c);
    }
    body = Buffer.concat(chunks);
  }
  const headers = {};
  for (const k of PASS) if (req.headers[k]) headers[k] = req.headers[k];

  try {
    const r = await fetch(target, { method: req.method, headers, body, signal: AbortSignal.timeout(TIMEOUT) });
    const out = { ...cors };
    // no content-length: fetch() has already un-gzipped the body, so the upstream length would cut it short
    for (const k of ["content-type", "cache-control"]) {
      const v = r.headers.get(k); if (v) out[k] = v;
    }
    res.writeHead(r.status, out);
    if (r.body) Readable.fromWeb(r.body).pipe(res); else res.end();
    console.log(new Date().toISOString(), req.method, target.hostname + target.pathname, r.status);
  } catch (e) {
    console.log(new Date().toISOString(), req.method, target.hostname, "ERR", e.name);
    send(res, 502, "upstream failed: " + e.name, cors);
  }
}).listen(PORT, HOST, () => console.log("lineart proxy on " + HOST + ":" + PORT));
