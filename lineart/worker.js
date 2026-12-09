/*
 * 07 Tools · LineArt — CORS proxy (Cloudflare Worker)
 *
 * Browsers may refuse to call Jimeng (Volcengine Ark) or FLUX (BFL) directly, and
 * FLUX result images have no CORS headers. This Worker forwards those calls and adds CORS.
 *
 * Deploy: dash.cloudflare.com → Workers & Pages → Create → "Hello World" Worker →
 *         Edit code → paste this file → Deploy. Put the https://<name>.<you>.workers.dev
 *         address into LineArt → 高级：跨域代理.
 *
 * Keys are passed through in the request headers and are never stored here.
 * Only the API hosts below and the page origins below are allowed, so it is not an open proxy.
 */
const HOSTS = [
  /^ark\.[a-z0-9-]+\.volces\.com$/,
  /^([a-z0-9-]+\.)*bfl\.ai$/,
  /^generativelanguage\.googleapis\.com$/,
];
const ORIGINS = [
  "https://tools.07s.link",
  "https://openc2023.github.io",
  "null", // the downloaded .html opened from disk
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/,
];
const PASS = ["authorization", "content-type", "accept", "x-key", "x-goog-api-key"];

export default {
  async fetch(req) {
    const origin = req.headers.get("Origin") || "";
    const okOrigin = ORIGINS.some(o => (typeof o === "string" ? o === origin : o.test(origin)));
    const cors = {
      "Access-Control-Allow-Origin": okOrigin ? origin : "https://tools.07s.link",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": PASS.join(", "),
      "Access-Control-Max-Age": "86400",
      "Vary": "Origin",
    };
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (!okOrigin) return new Response("origin not allowed", { status: 403, headers: cors });

    let target;
    try { target = new URL(new URL(req.url).searchParams.get("u")); }
    catch (e) { return new Response("missing ?u=<https url>", { status: 400, headers: cors }); }
    if (target.protocol !== "https:" || !HOSTS.some(h => h.test(target.hostname)))
      return new Response("host not allowed", { status: 403, headers: cors });

    const headers = new Headers();
    for (const k of PASS) { const v = req.headers.get(k); if (v) headers.set(k, v); }
    const r = await fetch(target, {
      method: req.method,
      headers,
      body: req.method === "POST" ? await req.arrayBuffer() : undefined,
    });
    const out = new Response(r.body, r);
    for (const [k, v] of Object.entries(cors)) out.headers.set(k, v);
    return out;
  },
};
