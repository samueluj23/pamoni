const COMMON = {
  "Strict-Transport-Security": "max-age=31536000",
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=(), clipboard-write=(self), web-share=(self)"
};

function secure(response, url) {
  const out = new Response(response.body, response);
  for (const [k, v] of Object.entries(COMMON)) out.headers.set(k, v);
  if (url.hostname !== "usepamoni.com") out.headers.set("X-Robots-Tag", "noindex, nofollow");
  return out;
}
function json(status, success, message) {
  return new Response(JSON.stringify({ success: success, message: message }), {
    status: status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'" }
  });
}
async function readLimited(request, limit) {
  const declared = Number(request.headers.get("Content-Length") || 0);
  if (declared > limit) throw new RangeError("Too large");
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) { await reader.cancel(); throw new RangeError("Too large"); }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const c of chunks) { bytes.set(c, offset); offset += c.byteLength; }
  return new TextDecoder().decode(bytes);
}

async function forms(request, env, url) {
  if (request.method !== "POST") return json(405, false, "Method not allowed.");
  const origin = request.headers.get("Origin");
  const hosts = String(env.ALLOWED_HOSTS || "").split(",").map(s => s.trim()).filter(Boolean);
  if (!origin || origin !== url.origin || !hosts.includes(url.hostname)) return json(403, false, "This request is not allowed.");
  if (!(request.headers.get("Content-Type") || "").toLowerCase().startsWith("application/json")) return json(415, false, "Unsupported request.");
  if (!env.TURNSTILE_SECRET || !env.WEB3FORMS_KEY) return json(503, false, "Forms are temporarily unavailable.");

  let body;
  try { body = JSON.parse(await readLimited(request, 65536)); }
  catch (e) { return json(e instanceof RangeError ? 413 : 400, false, "Invalid request."); }
  if (!body || typeof body !== "object" || !body.data || typeof body.data !== "object" || Array.isArray(body.data)) return json(400, false, "Invalid request.");
  const token = body.token;
  if (typeof token !== "string" || !token || token.length > 2048) return json(403, false, "Please complete the security check.");

  try {
    const check = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token, ...(request.headers.get("CF-Connecting-IP") ? { remoteip: request.headers.get("CF-Connecting-IP") } : {}) }),
      signal: AbortSignal.timeout(10000)
    });
    const verified = await check.json();
    if (!check.ok || verified.success !== true || verified.hostname !== url.hostname || verified.action !== "pamoni_form") {
      return json(403, false, "Please complete the security check again.");
    }

    const blocked = new Set(["access_key", "cc", "bcc", "to", "redirect", "redirecturl", "cf-turnstile-response", "__proto__", "constructor", "prototype"]);
    const entries = Object.entries(body.data);
    if (entries.length > 80) return json(400, false, "Invalid request.");
    const forwarded = Object.create(null);
    for (const [k, v] of entries) {
      if (blocked.has(k.toLowerCase())) continue;
      if (v === null || v === undefined) continue;
      if (!["string", "number", "boolean"].includes(typeof v)) return json(400, false, "Invalid request.");
      forwarded[k] = v;
    }
    if (forwarded.botcheck) return json(400, false, "Invalid request.");
    forwarded.access_key = env.WEB3FORMS_KEY;
    const sent = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json", "Origin": "https://usepamoni.com", "Referer": "https://usepamoni.com/" },
      body: JSON.stringify(forwarded),
      signal: AbortSignal.timeout(15000)
    });
    const result = await sent.json().catch(() => ({}));
    if (!sent.ok || result.success !== true) return json(502, false, "Your message was not sent. Please try again.");
    return json(200, true, "Sent.");
  } catch (e) {
    return json(502, false, "Your message was not sent. Please try again.");
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    let response;
    if (url.hostname === "www.usepamoni.com") {
      url.hostname = "usepamoni.com";
      url.protocol = "https:";
      response = Response.redirect(url.toString(), 301);
    } else if (url.protocol === "http:" && ["usepamoni.com", "www.usepamoni.com"].includes(url.hostname)) {
      url.protocol = "https:";
      response = Response.redirect(url.toString(), 301);
    } else if (url.pathname === "/api/forms") {
      response = await forms(request, env, url);
    } else if (url.pathname.startsWith("/api/")) {
      response = json(404, false, "Not found.");
    } else {
      if (request.method !== "GET" && request.method !== "HEAD") {
        response = json(405, false, "Method not allowed.");
        response.headers.set("Allow", "GET, HEAD");
        return secure(response, url);
      }
      const assetHeaders = new Headers(request.headers);
      assetHeaders.delete("If-None-Match");
      assetHeaders.delete("If-Modified-Since");
      assetHeaders.delete("Range");
      const assetRequest = new Request(request.url, {
        method: "GET",
        headers: assetHeaders,
        redirect: "manual"
      });
      const asset = await env.ASSETS.fetch(assetRequest);
      response = new Response(asset.body, asset);
      const type = response.headers.get("Content-Type") || "";
      let isPreview = false;
      if (type.includes("text/html") && asset.status !== 304) {
        const html = await asset.text();
        isPreview = /<body[^>]*class="[^"]*preview-group-mode/.test(html);
        const match = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]*)">/);
        if (match) response.headers.set("Content-Security-Policy", match[1] + "; frame-ancestors 'none'");
        response = new Response(request.method === "HEAD" ? null : html, response);
      } else if (request.method === "HEAD") {
        response = new Response(null, response);
      }
      if (isPreview) {
        response.headers.set("X-Robots-Tag", "noindex, nofollow");
        response.headers.set("Cache-Control", "private, no-store");
      }
    }
    return secure(response, new URL(request.url));
  }
};
