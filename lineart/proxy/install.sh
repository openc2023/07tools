#!/bin/sh
# 07 Tools · LineArt CORS proxy — one-shot installer for OpenWrt (x86) with Docker.
# Run on the router as root:   sh install.sh
# Re-running is safe: it replaces the container with the current version.
set -e
DIR=/opt/lineart-proxy
PORT=8787
NAME=lineart-proxy
IMAGE=node:22-alpine

say(){ printf '\n== %s\n' "$*"; }

# 1. docker
if ! command -v docker >/dev/null 2>&1; then
  say "Docker not found, installing (dockerd + docker)"
  if command -v opkg >/dev/null 2>&1; then opkg update && opkg install dockerd docker
  elif command -v apk >/dev/null 2>&1; then apk update && apk add dockerd docker
  else echo "no opkg/apk: install Docker first"; exit 1; fi
fi
if [ -x /etc/init.d/dockerd ]; then /etc/init.d/dockerd enable; /etc/init.d/dockerd start || true; fi
i=0; until docker info >/dev/null 2>&1; do i=$((i+1)); [ $i -gt 30 ] && { echo "dockerd did not start"; exit 1; }; sleep 1; done

# 2. program
say "Writing $DIR/server.mjs"
mkdir -p "$DIR"
cat > "$DIR/server.mjs" <<'LINEART_EOF'
// 07 Tools · LineArt — CORS proxy for Docker (same rules as ../worker.js).
// No dependencies: Node 18+ only. Listens on PORT (default 8787), plain HTTP —
// put it behind your HTTPS reverse proxy (the page is https, so the proxy must be too).
//
//   GET/POST /?u=<https url>          → forwards to the allowed API host, adds CORS headers
//   POST /?u=<bfl url>&wait=1         → FLUX: submits, then waits here until the image is done and
//                                       returns the final result (one browser request instead of
//                                       dozens of polls). Pages without &wait keep polling as before.
//   GET /health                       → "ok"
//   GET /status                       → {"uploading":n,"waiting":n}  (the page shows the queue)
//
// Peak load: at most SLOTS uploads go out at the same time (default 20, env SLOTS); the rest wait
// in line, so each student's images go through quickly one after another instead of everyone
// sharing the line at a crawl. The slot is freed as soon as the upload is done, not while the
// model is still working.
// Request bodies are streamed straight through (not held in memory), so a whole class at once is fine.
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
const BFL = /^([a-z0-9-]+\.)*bfl\.ai$/;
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
const WAIT_MAX = 270 * 1000;                 // stay under a 300 s reverse-proxy timeout
const POLL_EVERY = 1500;
const DONE = /Ready|Moderated|Error|Failed|not found|No Card/i;

const okOrigin = o => ORIGINS.some(x => (typeof x === "string" ? x === o : x.test(o)));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let active = 0;                              // open requests, shown in the log
const SLOTS = +process.env.SLOTS || 20;
let uploading = 0; const line = [];
function slot() {                            // resolves with a release() once an upload slot is free
  return new Promise(ok => {
    const go = () => { uploading++; let done = false; ok(() => { if (done) return; done = true; uploading--; const n = line.shift(); if (n) n(); }); };
    if (uploading < SLOTS) go(); else line.push(go);
  });
}

function send(res, code, text, cors) {
  res.writeHead(code, { ...cors, "content-type": "text/plain; charset=utf-8" });
  res.end(text);
}

// stream the request body through, counting bytes; aborts past MAX_BODY; frees the upload slot when it ends
function bodyStream(req, release) {
  let size = 0;
  req.on("data", c => { size += c.length; if (size > MAX_BODY) req.destroy(new Error("too large")); });
  req.on("end", release); req.on("close", release); req.on("error", release);
  return Readable.toWeb(req);
}

async function waitFlux(target, headers, req, res, cors, closed, release) {
  const r = await fetch(target, { method: "POST", headers, body: bodyStream(req, release), duplex: "half", signal: AbortSignal.timeout(TIMEOUT) });
  const txt = await r.text();
  let j = null; try { j = JSON.parse(txt); } catch {}
  if (!r.ok || !j || !(j.polling_url || j.id)) {          // an error or an unexpected answer: hand it back as is
    res.writeHead(r.status, { ...cors, "content-type": r.headers.get("content-type") || "application/json" });
    res.end(txt);
    return r.status;
  }
  let poll = null;
  try { poll = new URL(j.polling_url || "https://api.bfl.ai/v1/get_result?id=" + encodeURIComponent(j.id)); } catch {}
  let last = { ...j, status: "Pending" };
  if (poll && poll.protocol === "https:" && BFL.test(poll.hostname)) {
    const t0 = Date.now();
    while (!closed() && Date.now() - t0 < WAIT_MAX) {
      await sleep(POLL_EVERY);
      try {
        const p = await fetch(poll, { headers: { accept: "application/json", "x-key": headers["x-key"] || "" }, signal: AbortSignal.timeout(30000) });
        if (p.ok) { last = await p.json(); if (DONE.test(last.status || "")) break; }
      } catch {}
    }
  }
  last.id = last.id || j.id;                                // not done yet → the page carries on polling
  last.polling_url = j.polling_url || (poll && poll.href);
  if (!closed()) { res.writeHead(200, { ...cors, "content-type": "application/json" }); res.end(JSON.stringify(last)); }
  return "wait:" + last.status;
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
  if (url.pathname === "/status") {
    res.writeHead(200, { ...cors, "content-type": "application/json", "cache-control": "no-store" });
    return res.end(JSON.stringify({ uploading, waiting: line.length, slots: SLOTS }));
  }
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
  if (+req.headers["content-length"] > MAX_BODY) return send(res, 413, "request too large", cors);

  const headers = {};
  for (const k of PASS) if (req.headers[k]) headers[k] = req.headers[k];
  let gone = false;
  res.on("close", () => { gone = true; });
  active++;
  let release = () => {};
  try {
    if (req.method === "POST") release = await slot();      // queue at peak; GETs (polls, result images) never wait
    if (gone) { release(); return; }
    let status;
    if (req.method === "POST" && url.searchParams.get("wait") === "1" && BFL.test(target.hostname)) {
      status = await waitFlux(target, headers, req, res, cors, () => gone, release);
    } else {
      const r = await fetch(target, req.method === "POST"
        ? { method: "POST", headers, body: bodyStream(req, release), duplex: "half", signal: AbortSignal.timeout(TIMEOUT) }
        : { method: "GET", headers, signal: AbortSignal.timeout(TIMEOUT) });
      const out = { ...cors };
      // no content-length: fetch() has already un-gzipped the body, so the upstream length would cut it short
      for (const k of ["content-type", "cache-control"]) {
        const v = r.headers.get(k); if (v) out[k] = v;
      }
      res.writeHead(r.status, out);
      if (r.body) Readable.fromWeb(r.body).pipe(res); else res.end();
      status = r.status;
    }
    console.log(new Date().toISOString(), req.method, target.hostname + target.pathname, status, "open:" + active, "queue:" + line.length);
  } catch (e) {
    console.log(new Date().toISOString(), req.method, target.hostname, "ERR", e.name, e.message);
    if (!res.headersSent) send(res, /too large/.test(e.message) ? 413 : 502, "upstream failed: " + e.name, cors);
    else res.destroy();
  } finally { active--; release(); }
}).listen(PORT, HOST, () => console.log("lineart proxy on " + HOST + ":" + PORT));
LINEART_EOF

# 3. container (host network: listens straight on the router)
say "Starting container $NAME"
docker pull "$IMAGE"
docker rm -f "$NAME" >/dev/null 2>&1 || true
docker run -d --name "$NAME" --restart unless-stopped --network host --memory 1g \
  -e PORT=$PORT -e HOST=0.0.0.0 \
  -v "$DIR/server.mjs:/app/server.mjs:ro" -w /app "$IMAGE" node server.mjs

# 4. firewall: allow tcp/8787 from wan
if command -v uci >/dev/null 2>&1; then
  if ! uci show firewall | grep -q "name='Allow-LineArt-Proxy'"; then
    say "Opening tcp/$PORT on wan"
    uci add firewall rule >/dev/null
    uci set firewall.@rule[-1].name='Allow-LineArt-Proxy'
    uci set firewall.@rule[-1].src='wan'
    uci set firewall.@rule[-1].proto='tcp'
    uci set firewall.@rule[-1].dest_port="$PORT"
    uci set firewall.@rule[-1].target='ACCEPT'
    uci commit firewall
    /etc/init.d/firewall reload
  else
    say "Firewall rule Allow-LineArt-Proxy already there"
  fi
fi

# 5. check
sleep 2
say "Health check"
if command -v curl >/dev/null 2>&1; then curl -s "http://127.0.0.1:$PORT/health"; else wget -qO- "http://127.0.0.1:$PORT/health"; fi
echo
docker logs --tail 5 "$NAME"
say "Done. Proxy address for now: http://<public-ip>:$PORT  (works with the LineArt html opened from disk)"
echo "Later, after https://proxy.07s.link reverse-proxies to 127.0.0.1:$PORT, close the port again:"
echo "  uci delete firewall.\$(uci show firewall | grep \"name='Allow-LineArt-Proxy'\" | cut -d. -f2) && uci commit firewall && /etc/init.d/firewall reload"
