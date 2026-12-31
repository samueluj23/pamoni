const DEFAULT_ALLOWED_HOSTS = "usepamoni.com,www.usepamoni.com,pamoni.usepamoni.workers.dev";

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
function json(status, success, message, reason) {
  const payload = { success: success, message: message };
  if (reason) payload.reason = reason;
  return new Response(JSON.stringify(payload), {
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
  // Fall back to the known Pamoni hosts if the ALLOWED_HOSTS variable is ever missing from a deployment.
  const hosts = String(env.ALLOWED_HOSTS || DEFAULT_ALLOWED_HOSTS).split(",").map(s => s.trim()).filter(Boolean);
  if (!origin || origin !== url.origin || !hosts.includes(url.hostname)) return json(403, false, "This request is not allowed.", "origin");
  if (!(request.headers.get("Content-Type") || "").toLowerCase().startsWith("application/json")) return json(415, false, "Unsupported request.", "content_type");
  if (!env.TURNSTILE_SECRET) return json(503, false, "Forms are temporarily unavailable.", "not_configured");

  let body;
  try { body = JSON.parse(await readLimited(request, 16384)); }
  catch (e) { return json(e instanceof RangeError ? 413 : 400, false, "Invalid request."); }
  if (!body || typeof body !== "object") return json(400, false, "Invalid request.");
  const token = body.token;
  if (typeof token !== "string" || !token || token.length > 2048) return json(403, false, "Please complete the security check.", "missing_token");

  try {
    const params = new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token });
    const ip = request.headers.get("CF-Connecting-IP");
    if (ip) params.set("remoteip", ip);
    const check = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params,
      signal: AbortSignal.timeout(10000)
    });
    const verified = await check.json();
    if (!check.ok || verified.success !== true || verified.hostname !== url.hostname || verified.action !== "pamoni_form") {
      // Only Cloudflare's own error codes (e.g. "timeout-or-duplicate"), never secrets or tokens.
      const codes = Array.isArray(verified["error-codes"]) ? verified["error-codes"].map(c => String(c).slice(0, 40)).slice(0, 5) : [];
      const reason = !check.ok ? "siteverify_http_" + check.status
        : verified.success !== true ? "siteverify:" + (codes.join(",") || "failed")
        : verified.hostname !== url.hostname ? "hostname_mismatch"
        : "action_mismatch";
      return json(403, false, "Please complete the security check again.", reason);
    }
    return json(200, true, "Verified.");
  } catch (e) {
    return json(502, false, "Security check could not be verified. Please try again.", "siteverify_unreachable");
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
