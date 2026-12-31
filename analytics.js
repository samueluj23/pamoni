/* Pamoni analytics: cookieless GoatCounter counts. The owner's own visits and automated tests are excluded. */
(function () {
  "use strict";
  var OWNER_TOKEN = "UNr5fdyg1Ldc";
  var KEY = "pamoni_owner";
  var COOKIE_DAYS = 400;


  /* Link preview crawlers and automation. Most crawlers never run JavaScript anyway. */
  var BOT_UA = /facebookexternalhit|facebot|meta-external|telegrambot|twitterbot|slackbot|discordbot|linkedinbot|skypeuripreview|embedly|pinterest|redditbot|googlebot|bingbot|applebot|bot\b|crawler|spider|headlesschrome|phantomjs|puppeteer|playwright|lighthouse|chrome-lighthouse|pagespeed/i;

  function readCookie(name) {
    try {
      var m = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
      return m ? decodeURIComponent(m[1]) : "";
    } catch (e) { return ""; }
  }
  function writeCookie(name, value, days) {
    try {
      var exp = new Date(Date.now() + days * 864e5).toUTCString();
      document.cookie = name + "=" + encodeURIComponent(value) + "; expires=" + exp + "; path=/; SameSite=Lax" + (location.protocol === "https:" ? "; Secure" : "");
    } catch (e) {}
  }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }

  function params() { try { return new URLSearchParams(location.search); } catch (e) { return null; } }
  function cleanUrl(q) {
    try {
      var qs = q.toString();
      history.replaceState(history.state, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
    } catch (e) {}
  }

  function isOwner() { return lsGet(KEY) === "1" || readCookie(KEY) === "1"; }
  function setOwner(on) {
    lsSet(KEY, on ? "1" : null);
    writeCookie(KEY, on ? "1" : "", on ? COOKIE_DAYS : -1);
  }

  function isAutomated() {
    try { if (navigator.webdriver === true) return true; } catch (e) {}
    try { if (BOT_UA.test(navigator.userAgent || "")) return true; } catch (e) {}
    return false;
  }

  function toast(msg) {
    function show() {
      if (!document.body || document.getElementById("pamoni-owner-toast")) return;
      var t = document.createElement("div");
      t.id = "pamoni-owner-toast";
      t.setAttribute("role", "status");
      t.setAttribute("aria-live", "polite");
      t.textContent = msg;
      /* Phones: top centre. Wider screens (over 860px, where the header shows its menu): bottom centre,
         so the toast never covers the header or the Trust link. */
      if (!document.getElementById("pamoni-owner-toast-style")) {
        var st = document.createElement("style");
        st.id = "pamoni-owner-toast-style";
        st.textContent = "#pamoni-owner-toast{top:calc(16px + env(safe-area-inset-top, 0px))}@media (min-width:861px){#pamoni-owner-toast{top:auto;bottom:24px}}";
        (document.head || document.documentElement).appendChild(st);
      }
      t.style.cssText = "position:fixed;left:50%;transform:translateX(-50%) translateY(8px);z-index:2147483000;max-width:calc(100vw - 32px);box-sizing:border-box;padding:10px 16px;border-radius:12px;background:#0B3B2E;color:#FBF7EE;font:500 14px/1.4 Inter,system-ui,-apple-system,'Segoe UI',sans-serif;text-align:center;box-shadow:0 6px 20px rgba(11,59,46,.22);opacity:0;transition:opacity .2s ease,transform .2s ease;pointer-events:none";
      document.body.appendChild(t);
      requestAnimationFrame(function () { t.style.opacity = "1"; t.style.transform = "translateX(-50%) translateY(0)"; });
      setTimeout(function () {
        t.style.opacity = "0";
        setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 300);
      }, 4500);
    }
    if (document.body) show(); else document.addEventListener("DOMContentLoaded", show);
  }

  var q = params();
  var ownerNotice = "";

  /* 1. Owner link: ?me=<token> turns counting off for this browser, ?me=off turns it back on. */
  if (q && q.has("me")) {
    var me = String(q.get("me") || "").trim();
    if (me === OWNER_TOKEN) { setOwner(true); ownerNotice = "Your visits won't be counted on this phone"; }
    else if (me.toLowerCase() === "off") { setOwner(false); ownerNotice = "Your visits will be counted again on this phone"; }
    q.delete("me");
    cleanUrl(q);
  } else if (isOwner()) {
    /* Keep both stores in step, and refresh the cookie so it lasts. */
    setOwner(true);
  }

  /* Remove old outreach tags from the address bar. */
  if (q && q.has("from")) {
    q.delete("from");
    ["utm_source","utm_medium","utm_campaign"].forEach(function (k) { q.delete(k); });
    cleanUrl(q);
  }

  /* Remove cookies left by the previous Google Analytics setup. */
  try {
    document.cookie.split(";").forEach(function (c) {
      var name = c.split("=")[0].trim();
      if (name !== "_ga" && name.indexOf("_ga_") !== 0) return;
      var expired = name + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax";
      document.cookie = expired;
      document.cookie = expired + "; domain=" + location.hostname;
      document.cookie = expired + "; domain=.usepamoni.com";
    });
    lsSet("pamoni_consent", null);
  } catch (e) {}

  var skip = isOwner() || isAutomated();
  window.PAMONI_ANALYTICS_OFF = skip;
  if (ownerNotice) toast(ownerNotice);

  /* To move Pamoni to its own GoatCounter site, change this code and the CSP host in both build scripts. */
  var SITE = "samuelj";
  var HOST = "https://" + SITE + ".goatcounter.com";
  var VERSION = "20261231gc1";
  var current = document.currentScript || document.querySelector('script[src*="analytics.js"]');
  var base = new URL("./", current && current.src ? current.src : location.href);
  var queue = [];
  var ready = false;
  var started = false;
  var viewed = false;

  function validSlug(s) {
    return typeof s === "string" && /^[a-z][a-z0-9-]{0,79}$/.test(s) && !/[0-9]{7,}/.test(s);
  }
  function privateSignal() {
    try {
      var dnt = navigator.doNotTrack || window.doNotTrack || navigator.msDoNotTrack;
      return dnt === "1" || dnt === "yes" || navigator.globalPrivacyControl === true || lsGet("skipgc") === "t";
    } catch (e) { return true; }
  }
  function blocked() {
    if (skip || privateSignal()) return true;
    if (location.hostname !== "usepamoni.com" && location.hostname !== "www.usepamoni.com") return true;
    var b = document.body;
    if (/^\/(p|tracker-demo)(\/|$)/.test(location.pathname)) return true;
    if (b && b.classList.contains("preview-group-mode")) return true;
    try { if (window.top !== window) return true; } catch (e) { return true; }
    return false;
  }

  function send(item) {
    try {
      if (blocked() || !ready) return;
      var gc = window.goatcounter;
      if (!gc || typeof gc.count !== "function" || gc.filter()) return;
      gc.count({ path: item.path, title: item.title, event: item.event });
    } catch (e) { /* Counting must never stop a button from working. */ }
  }
  function record(item) {
    if (!started || blocked()) return;
    if (!ready) { if (queue.length < 30) queue.push(item); return; }
    send(item);
  }

  var LABELS = {
    "wa-tap": "WhatsApp tap",
    "share": "Share",
    "status-open": "Status picture opened",
    "status-picture": "Status picture shared or saved",
    "status-copy": "Status text copied"
  };
  window.PamoniCount = function (event, slug) {
    try {
      if (!Object.prototype.hasOwnProperty.call(LABELS, event) || !validSlug(slug)) return;
      var live = window.LIVE_GROUPS;
      if (!Array.isArray(live)) return;
      var known = live.some(function (g) {
        if (!g || g.preview || g.example) return false;
        var own = String(g.slug || g.name || "").trim().toLowerCase();
        if (!g.slug) own = own.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
        return own === slug;
      });
      if (!known) return;
      record({ path: event + "/" + slug, title: "Pamoni " + LABELS[event] + ": " + slug, event: true });
    } catch (e) {}
  };

  function pagePath() {
    var b = document.body;
    if (document.title === "Page not found, Pamoni") return "/404";
    var slug = b ? (b.getAttribute("data-page-group") || "").trim().toLowerCase() : "";
    if (validSlug(slug)) return "/" + slug;
    var p = location.pathname.replace(/\/index\.html$/, "/").replace(/\/+$/, "");
    if (!p) return "/";
    if (/^\/(find|privacy|terms|verify|prices)$/.test(p)) return p;
    if (/^\/prices\/(lagos|abuja|port-harcourt|benin-city|calabar|uyo)$/.test(p)) return p;
    return "/404";
  }

  function legacyRedirect() {
    if (!document.body || document.body.hasAttribute("data-page-group") || !document.getElementById("single-group")) return false;
    var slug = "";
    try { slug = (new URLSearchParams(location.search).get("group") || "").trim().toLowerCase(); } catch (e) {}
    if (!slug) return false;
    return (window.LIVE_GROUPS || []).concat(window.PREVIEW_GROUPS || []).some(function (g) {
      return g && String(g.slug || "").trim().toLowerCase() === slug;
    });
  }

  function view() {
    if (viewed || blocked()) return;
    if (document.visibilityState === "prerender") {
      document.addEventListener("visibilitychange", view, { once: true });
      return;
    }
    viewed = true;
    var p = pagePath();
    record({ path: "/pamoni" + p, title: p === "/" ? "Pamoni home" : "Pamoni " + p, event: false });
  }

  function begin() {
    if (started || blocked() || legacyRedirect()) return;
    started = true;
    window.goatcounter = { no_onload: true, no_events: true };
    var s = document.createElement("script");
    s.async = true;
    s.src = new URL("assets/goatcounter-count.js?v=" + VERSION, base).href;
    s.setAttribute("data-goatcounter", HOST + "/count");
    s.onload = function () {
      try {
        /* Send only the page or event and its label. Never send query strings, referrers or contact links. */
        window.goatcounter.get_data = function (vars) {
          var data = { p: vars.path, t: vars.title, e: !!vars.event };
          if (vars.event) data.ns = true;
          return data;
        };
        ready = true;
        var pending = queue;
        queue = [];
        pending.forEach(send);
      } catch (e) { queue = []; }
    };
    s.onerror = function () { queue = []; };
    document.head.appendChild(s);
    view();
  }

  /* The static listing link works before app.js replaces it. Read no contact details here. */
  document.addEventListener("click", function (e) {
    try {
      var a = e.target && e.target.closest ? e.target.closest("a.cta-btn[data-contact], a.cta-btn[href*='#pamoni-wa=']") : null;
      if (!a || a.hasAttribute("data-wa") || a.hasAttribute("data-wa-bar")) return;
      if (a.closest(".listing, .dir-card, form")) return;
      window.PamoniCount("wa-tap", (document.body.getAttribute("data-page-group") || "").trim().toLowerCase());
    } catch (err) {}
  }, true);

  if (document.readyState !== "complete") {
    var done = false;
    var run = function () { if (!done) { done = true; begin(); } };
    document.addEventListener("DOMContentLoaded", run, { once: true });
    window.addEventListener("load", run, { once: true });
  } else begin();
})();
