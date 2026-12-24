/* Pamoni analytics loader: keeps the owner's own visits and automated tests out of GA4,
   and turns short ?from= tags on outreach links into proper campaign attribution.
   Loaded synchronously at the top of every page, before anything else. */
(function () {
  "use strict";
  var MID = "G-4ZNG1S0WMS";
  var OWNER_TOKEN = "UNr5fdyg1Ldc";
  var KEY = "pamoni_owner";
  var COOKIE_DAYS = 400;

  /* ?from=<tag> on outreach links. Each becomes utm_source, utm_medium and utm_campaign. */
  var FROM_TAGS = {
    wa: ["whatsapp", "outreach"],
    fb: ["facebook", "dm"],
    ig: ["instagram", "social"],
    x: ["x", "social"],
    status: ["whatsapp", "status"],
    tt: ["tiktok", "social"],
    share: ["pamoni", "share"]
  };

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

  /* 2. Source tag: ?from=wa becomes utm_source, utm_medium and utm_campaign before GA reads the URL. */
  var tagged = false;
  if (q && q.has("from")) {
    var tag = String(q.get("from") || "").trim().toLowerCase();
    var map = Object.prototype.hasOwnProperty.call(FROM_TAGS, tag) ? FROM_TAGS[tag] : null;
    q.delete("from");
    if (map && !q.has("utm_source")) {
      q.set("utm_source", map[0]);
      q.set("utm_medium", map[1]);
      q.set("utm_campaign", "outreach");
      tagged = true;
    }
    /* Write the change to the address bar now, so GA reads the utm values (or, for an unknown tag, a clean URL). */
    cleanUrl(q);
  }

  var skip = isOwner() || isAutomated();
  window.PAMONI_ANALYTICS_OFF = skip;

  /* 3. Load GA4 only when this visit should count. */
  if (!skip) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { dataLayer.push(arguments); };
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + MID;
    (document.head || document.documentElement).appendChild(s);
    window.gtag("js", new Date());
    window.gtag("config", MID);
  }

  /* 4. Once GA has read the tagged URL, take the utm values back out of the address bar. */
  if (tagged) {
    var strip = function () {
      var p = params();
      if (!p) return;
      p.delete("utm_source"); p.delete("utm_medium"); p.delete("utm_campaign");
      cleanUrl(p);
    };
    if (skip) strip();
    else setTimeout(strip, 1500);
  }

  if (ownerNotice) toast(ownerNotice);
})();
