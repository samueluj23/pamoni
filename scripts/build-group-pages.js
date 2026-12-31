#!/usr/bin/env node
/*
  Builds the Pamoni pages that come from data:

    /<slug>/index.html          one full page per group or seller (live and preview)
    /prices/index.html          prices by city
    /prices/<city>/index.html   city price page (Lagos, Abuja, Port Harcourt, Benin City, Calabar, Uyo)
    sitemap.xml                 live, indexable pages only
    robots.txt

  Run after adding or editing data/groups.js or data/prices.js:
    node scripts/build-group-pages.js

  Group pages are copies of index.html with the paths moved up one folder (../), the
  group's own title, description, share image and canonical, and the group's details
  written into the HTML so search engines and link previews see them without scripts.
  app.js then draws the interactive listing on top.

  Optional per-group fields in data/groups.js:
    ogDescription: custom preview text
    ogImage: custom preview image path (relative to the site root)
    updated: "YYYY-MM-DD" date of the last change, used as <lastmod> in the sitemap
    alsoOffers: additional services, e.g. ["Food sharing", "Market errands"]
    instagram: Instagram handle or full https profile URL
    facebook: full https Facebook page URL (hidden when empty)
*/
"use strict";

var fs = require("fs");
var path = require("path");
var vm = require("vm");
var crypto = require("crypto");

var ROOT = path.resolve(__dirname, "..");
var SITE = "https://usepamoni.com/";

var STRIP_THUMBS = {
  "assets/mimi/mimi-haul-1.jpg": "assets/thumbs/mimi-haul-1-360.webp",
  "assets/mimi/mimi-haul-2.jpg": "assets/thumbs/mimi-haul-2-360.webp",
  "assets/mimi/mimi-haul-3.jpg": "assets/thumbs/mimi-haul-3-360.webp",
  "assets/mimi/mimi-haul-4.jpg": "assets/thumbs/mimi-haul-4-360.webp",
  "assets/groups/rewagold-sharing-1.jpg": "assets/thumbs/rewagold-sharing-1-360.webp",
  "assets/groups/vee-flyer.jpg": "assets/thumbs/vee-flyer-360.webp"
};
function stripThumb(src, g) {
  return (g && g.thumbs && g.thumbs.strip && g.thumbs.strip[src]) || STRIP_THUMBS[src] || src;
}
function loadWindow(file) {
  var code = fs.readFileSync(path.join(ROOT, file), "utf8");
  var sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: file });
  return sandbox.window;
}

function slugify(g) {
  if (g && g.slug) return String(g.slug).trim().toLowerCase();
  var base = String((g && g.name) || "").toLowerCase();
  if (base.normalize) base = base.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
  return base.replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function esc(v) {
  return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

function read(file) { return fs.readFileSync(path.join(ROOT, file), "utf8"); }
function encodeContact(v) {
  return Buffer.from(String(v).split("").reverse().join(""), "utf8").toString("base64");
}
function decodeContact(v) {
  v = String(v || "");
  if (v.indexOf("enc:") !== 0) return v;
  return Buffer.from(v.slice(4), "base64").toString("utf8").split("").reverse().join("");
}
var PAMONI_CONTACT_ENCODED = "enc:MjE3MDMyNjMwODQzMg==";
function protectContacts(htmlText) {
  return htmlText.replace(/<a\b[^>]*>/gi, function (tag) {
    return tag.replace(/\shref="(https?:\/\/(?:wa\.me|api\.whatsapp\.com)[^"]*|tel:[^"]*)"/i, function (all, href) {
      var value = href.replace(/&amp;/g, "&").replace("https://wa.me/PAMONI_CONTACT", "https://wa.me/" + decodeContact(PAMONI_CONTACT_ENCODED));
      if (/^tel:/i.test(value)) {
        return ' href="/privacy/#contact-help" data-contact-kind="tel" data-contact="' + encodeContact(decodeContact(value.slice(4))) + '"';
      }
      var u = new URL(value);
      var number = u.hostname === "wa.me" ? u.pathname.replace(/^\//, "") : (u.searchParams.get("phone") || "");
      if (!number) return all;
      var text = u.searchParams.get("text") || "";
      var email = /\sdata-email(?:\s|=|>)/.test(tag);
      var fallback = "/privacy/#contact-help";
      return ' href="' + fallback + '"' + (email ? "" : ' data-contact="' + encodeContact(number) + '"' + (text ? ' data-contact-text="' + text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;") + '"' : ""));
    });
  });
}

function addNoScriptContacts(htmlText) {
  var found = false;
  htmlText = htmlText.replace(/<a\b[^>]*>[\s\S]*?<\/a>(<noscript class="contact-fallback">[\s\S]*?<\/noscript>)?/gi, function (all) {
    var open = all.slice(0, all.indexOf(">") + 1);
    if (!/\sdata-contact(?:\s|=)|\sdata-email(?:\s|=|>)/.test(open)) return all;
    var end = all.indexOf("</a>") + 4;
    var original = all.slice(0, end);
    found = true;
    var cls = /\sclass="([^"]*)"/.exec(open);
    var hidden = /\shidden(?:\s|=|>)/.test(open) ? " hidden" : "";
    return original + '<noscript class="contact-fallback"><a href="/privacy/#contact-help"' +
      (cls ? ' class="' + cls[1] + '"' : "") + hidden +
      ' aria-label="Contact Pamoni by email">Email Pamoni</a></noscript>';
  });
  if (found && htmlText.indexOf("noscript.contact-fallback{") === -1) {
    htmlText = htmlText.replace("</head>", '<noscript><style>a[data-contact],a[data-email]{display:none!important}noscript.contact-fallback{display:contents}</style></noscript>\n</head>');
  }
  return htmlText;
}

var TRUST_LINE = "Pamoni will never ask you to pay from a new number or send money to an unknown account.";
function cspHash(s) {
  return "'sha256-" + crypto.createHash("sha256").update(s.replace(/\r\n?/g, "\n"), "utf8").digest("base64") + "'";
}
var analyticsSource = fs.readFileSync(path.join(ROOT, "analytics.js"), "utf8");
var analyticsStyleHashes = [];
[/st\.textContent = ("(?:[^"\\]|\\.)*");/].forEach(function (re) {
  var m = re.exec(analyticsSource);
  if (!m) throw new Error("Could not read analytics styles for the security policy.");
  analyticsStyleHashes.push(cspHash(JSON.parse(m[1])));
});
function secureHTML(html) {
  html = html.replace(/<!-- security-meta -->[\s\S]*?<!-- end-security-meta -->\n?/g, "");
  if (html.indexOf('class="footer-safety"') === -1) {
    if (html.indexOf('<p class="footer-disclaimer">') !== -1) {
      html = html.replace(/(<p class="footer-disclaimer">[\s\S]*?<\/p>)/, function (m) {
        return m + '<p class="footer-safety">' + TRUST_LINE + "</p>";
      });
    } else if (html.indexOf("</footer>") !== -1) {
      html = html.replace("</footer>", '<p class="footer-safety">' + TRUST_LINE + "</p></footer>");
    }
  }
  var scripts = [], styles = analyticsStyleHashes.slice();
  html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, function (all, attrs, body) {
    if (/\bsrc\s*=/i.test(attrs) || /type\s*=\s*["']application\/ld\+json["']/i.test(attrs)) return all;
    var h = cspHash(body);
    if (scripts.indexOf(h) === -1) scripts.push(h);
    return all;
  });
  html.replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gi, function (all, body) {
    var h = cspHash(body);
    if (styles.indexOf(h) === -1) styles.push(h);
    return all;
  });
  var csp = [
    "default-src 'self'",
    ("script-src 'self' " + scripts.join(" ")).trim().replace(/  +/g, " "),
    "style-src 'self' " + styles.join(" "),
    "img-src 'self' data: blob: https://pamoni.goatcounter.com",
    "font-src 'self'",
    "connect-src 'self' https://api.web3forms.com https://pamoni.goatcounter.com",
    "frame-src 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' https://api.web3forms.com https://wa.me"
  ].join("; ");
  var meta = '<!-- security-meta --><meta http-equiv="Content-Security-Policy" content="' + csp + '">\n<meta name="referrer" content="strict-origin-when-cross-origin"><!-- end-security-meta -->\n';
  if (!/<meta charset="utf-8">/i.test(html)) throw new Error("Missing charset in HTML page.");
  return html.replace(/<meta charset="utf-8">\n?/i, function () { return '<meta charset="utf-8">\n' + meta; });
}

function write(file, text) {
  if (/\.html$/.test(file)) text = text.replace(/((?:^|[\/"\x27])(analytics|app|tracker)\.js)\?v=[0-9a-z]+/g, function (all, prefix, name) {
    return prefix + "?v=" + crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, name + ".js"))).digest("hex").slice(0, 12);
  });
  if (/\.html$/.test(file)) text = secureHTML(addNoScriptContacts(protectContacts(text)));
  var full = path.join(ROOT, file);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  var old = fs.existsSync(full) ? fs.readFileSync(full, "utf8") : null;
  if (old !== text) fs.writeFileSync(full, text);
}

function assetVersion() {
  var m = /styles\.css\?v=([0-9a-z]+)/.exec(read("index.html"));
  return m ? m[1] : "";
}

/* Move relative links on a copy of the home page up by "up" folders */
function rebase(html, up) {
  var pre = new Array(up + 1).join("../");
  html = html.replace(/\b(href|src)="(?!https?:|mailto:|tel:|#|\/|\.\.?\/|data:)([^"]+)"/g, function (m, attr, url) {
    return attr + '="' + pre + url + '"';
  });
  html = html.replace(/\bhref="#([^"]*)"/g, function (m, h) { return 'href="' + pre + '#' + h + '"'; });
  html = html.replace(/\bhref="\.\/#([^"]*)"/g, function (m, h) { return 'href="' + pre + '#' + h + '"'; });
  html = html.replace(/\bhref="\.\/([^"#][^"]*)"/g, function (m, h) { return 'href="' + pre + h + '"'; });
  html = html.replace(/\bhref="\?([^"]*)"/g, function (m, q) { return 'href="' + pre + '?' + q + '"'; });
  return html;
}

function setMeta(html, attr, name, value) {
  var re = new RegExp('<meta ' + attr + '="' + name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + '" content="[^"]*">');
  if (re.test(html)) return html.replace(re, '<meta ' + attr + '="' + name + '" content="' + esc(value) + '">');
  return html.replace("</title>", '</title>\n<meta ' + attr + '="' + name + '" content="' + esc(value) + '">');
}

function imageSize(file) {
  try {
    var b = fs.readFileSync(path.join(ROOT, file));
    if (b.length > 24 && b[0] === 0x89 && b[1] === 0x50) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), type: "image/png" };
    if (b[0] === 0xff && b[1] === 0xd8) {
      var i = 2;
      while (i < b.length) {
        if (b[i] !== 0xff) { i++; continue; }
        var marker = b[i + 1];
        var len = b.readUInt16BE(i + 2);
        if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
          return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7), type: "image/jpeg" };
        }
        i += 2 + len;
      }
    }
  } catch (e) { /* missing */ }
  return null;
}

var PRIVATE_PREVIEWS = process.env.PAMONI_PREVIEW_FILE ||
  (fs.existsSync("/workspace/group-buy-pilot/preview-data/previews.js") ?
    "/workspace/group-buy-pilot/preview-data/previews.js" : path.join(ROOT, ".private", "previews.js"));
var buildGw = loadWindow("data/groups.js");
if (buildGw.PREVIEW_GROUPS && buildGw.PREVIEW_GROUPS.length) {
  throw new Error("Move preview records out of public data/groups.js into private preview storage. See README.md.");
}
if ((buildGw.LIVE_GROUPS || []).some(function (g) { return g && g.preview; })) {
  throw new Error("A preview record is in LIVE_GROUPS. Use private preview storage or remove preview: true after approval.");
}
function safeJSON(v) {
  return JSON.stringify(v).replace(/</g, "\\u003c").split("\u2028").join("\\u2028").split("\u2029").join("\\u2029");
}
var PRIVATE_DATA = [];
if (fs.existsSync(PRIVATE_PREVIEWS)) {
  var privateText = fs.readFileSync(PRIVATE_PREVIEWS, "utf8");
  var privateBox = { window: {} };
  vm.runInNewContext(privateText, privateBox, { filename: "private previews" });
  PRIVATE_DATA = privateBox.window.PREVIEW_GROUPS || [];
  var beforePrivate = JSON.stringify(PRIVATE_DATA);
  PRIVATE_DATA.forEach(function (g) {
    if (!g || !g.name) return;
    g.preview = true;
    var existing = g.legacyPreview && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(String(g.slug || ""));
    var random = g.randomPreview && /^p\/[a-z0-9]+(?:-[a-z0-9]+)*-[a-z0-9]{6}$/.test(String(g.slug || ""));
    if (!existing && !random) {
      var base = slugify({ name: g.slug ? String(g.slug).replace(/^p\//, "") : g.name }) || "preview";
      var alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
      var candidate;
      do {
        var suffix = "";
        for (var i = 0; i < 6; i++) suffix += alphabet[crypto.randomInt(alphabet.length)];
        candidate = "p/" + base + "-" + suffix;
      } while (fs.existsSync(path.join(ROOT, candidate)) || PRIVATE_DATA.some(function (o) { return o && o.slug === candidate; }));
      g.slug = candidate;
      g.randomPreview = true;
      delete g.legacyPreview;
    }
    (function encodeAll(v) {
      if (!v || typeof v !== "object") return;
      Object.keys(v).forEach(function (k) {
        if ((k === "whatsapp" || k === "tel") && v[k] && String(v[k]).indexOf("enc:") !== 0) v[k] = "enc:" + encodeContact(v[k]);
        else encodeAll(v[k]);
      });
    })(g);
  });
  if (beforePrivate !== JSON.stringify(PRIVATE_DATA)) {
    var comment = /^(?:\/\*[\s\S]*?\*\/\s*)*/.exec(privateText)[0];
    fs.writeFileSync(PRIVATE_PREVIEWS, comment + "window.PREVIEW_GROUPS = " + JSON.stringify(PRIVATE_DATA, null, 2) + ";\n", { mode: 0o600 });
  }
  var seen = {};
  (buildGw.LIVE_GROUPS || []).forEach(function (g) { if (g) seen[slugify(g)] = true; });
  PRIVATE_DATA.forEach(function (g) {
    if (!g || !g.name) return;
    var s = slugify(g);
    if (seen[s]) throw new Error("Duplicate listing path. Give the approved live listing a clean public slug and remove its old preview.");
    seen[s] = true;
  });
} else {
  console.warn("Private preview data not found. Existing preview pages will be kept.");
}

/* ---------------- Groups ---------------- */
var gw = loadWindow("data/groups.js");
var LIVE = (gw.LIVE_GROUPS || []).filter(function (g) { return g && !g.example && g.name; });
var PREVIEW = PRIVATE_DATA.filter(function (g) { return g && g.name; });
PREVIEW.forEach(function (g) {
  var raw = String(g.category || "").trim();
  var category = (gw.PAMONI_CATEGORY_ALIASES || {})[raw] || raw;
  var type = String(g.listingType || "").trim().toLowerCase();
  g.isSeller = type ? type === "seller" : (gw.PAMONI_SELLER_CATEGORIES || []).indexOf(category) !== -1 || !!String(g.sellsTo || "").trim();
});
var ALIASES = gw.PAMONI_CATEGORY_ALIASES || {};
function catOf(g) { var c = String(g.category || "").trim(); return ALIASES[c] || c; }
function plansOf(g) { return (g.plans || g.packages || g.services || []).filter(function (p) { return p && typeof p === "object"; }); }

function amount(s) {
  var n = parseInt(String(s || "").replace(/[^\d]/g, ""), 10);
  return isNaN(n) ? null : n;
}
function lowestPrice(g) {
  var best = null;
  plansOf(g).forEach(function (p) {
    var label = p.monthly || p.price;
    var n = amount(label);
    if (n != null && (best == null || n < best.n)) best = { n: n, label: label, unit: p.unit };
  });
  return best;
}
function groupDescription(g) {
  if (g.ogDescription) return g.ogDescription;
  var kind = catOf(g).toLowerCase();
  var parts = [(g.city ? g.city + " " : "") + kind + "."];
  var low = lowestPrice(g);
  var extras = [];
  if (plansOf(g).some(function (p) { return Array.isArray(p.items) && p.items.length; })) extras.push("full item lists");
  if (Array.isArray(g.photos) && g.photos.length) extras.push("past delivery photos");
  var tail = low ? "From " + low.label + (low.unit ? " " + low.unit : "") : "";
  if (extras.length) tail += (tail ? " with " : "") + extras.join(" and ");
  if (tail) parts.push(tail + ".");
  return parts.join(" ");
}
function groupImage(g, slug) {
  if (g.ogImage) return String(g.ogImage).replace(/^\//, "");
  if (fs.existsSync(path.join(ROOT, "assets", "share", slug + ".jpg"))) return "assets/share/" + slug + ".jpg";
  return (Array.isArray(g.photos) && g.photos[0] && g.photos[0].src) || "assets/og-image.png";
}
function waNumber(num) {
  num = decodeContact(num);
  var d = String(num || "").replace(/\D/g, "");
  if (d.charAt(0) === "0") d = "234" + d.slice(1);
  return d;
}

/* Static copy of the listing, replaced by app.js once it runs */
/* Use the same services and social renderer for the initial HTML and the browser. */
var listingExtras = (function () {
  var source = fs.readFileSync(path.join(ROOT, "app.js"), "utf8");
  var match = /\/\* BEGIN shared listing extras \*\/([\s\S]*?)\/\* END shared listing extras \*\//.exec(source);
  if (!match) throw new Error("Shared listing extras renderer is missing from app.js.");
  return vm.runInNewContext(match[1] + "\nlistingExtras;", { URL: URL });
})();

var listingCatalog = (function () {
  var source = fs.readFileSync(path.join(ROOT, "app.js"), "utf8");
  var match = /\/\* BEGIN shared listing catalog \*\/([\s\S]*?)\/\* END shared listing catalog \*\//.exec(source);
  if (!match) throw new Error("Shared listing catalog renderer is missing from app.js.");
  return vm.runInNewContext(match[1] + "\nlistingCatalog;", {})();
})();

function staticListing(g) {
  var h = [];
  h.push('<article class="listing listing-detail">');
  if (g.preview) h.push('<p class="listing-preview">Preview for the Organizer. This page is not listed on Pamoni yet.</p>');
  h.push('<div class="listing-body">');
  h.push('<div class="listing-id"><div class="listing-id-text"><h1 class="listing-name">' + esc(g.name) + '</h1>');
  var loc = g.location || g.city || "";
  if (loc) h.push('<p class="listing-loc">' + esc(loc) + '</p>');
  h.push('</div></div>');
  if (catOf(g)) h.push('<p>' + esc(catOf(g)) + (g.preview || g.verified === false ? "" : ". Verified by Pamoni") + '</p>');
  var photos = Array.isArray(g.photos) ? g.photos.filter(function (p) { return p && p.src; }) : [];
  if (photos.length) h.push('<div class="photos' + (g.heroPhoto ? ' photos-hero' : '') + '"><div class="photo-strip">' + photos.map(function (p, i) { return '<img src="../' + esc(stripThumb(p.src, g)) + '" alt="' + esc(p.alt || p.caption || g.name) + '" width="160" height="100"' + (i === 0 ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async">'; }).join("") + '</div></div>');
  var facts = [];
  if (Array.isArray(g.facts)) g.facts.forEach(function (f) { if (f && f.label && f.value) facts.push([f.label, f.value]); });
  else [["Cycle", g.cycle], ["Schedule", g.schedule], ["Distribution", g.distribution], ["Entry fee", g.entry]].forEach(function (f) { if (f[1]) facts.push(f); });
  if (facts.length) h.push(listingCatalog.facts(facts));
  var plans = plansOf(g);
  if (listingCatalog.groupsOf(g).length) {
    h.push(listingCatalog.catalog(g, g.plansTitle || "What we sell"));
  } else if (plans.length) {
    h.push('<h2>' + esc(g.plansTitle || "Packages") + '</h2>');
    plans.forEach(function (p) {
      var price = p.monthly || p.price || "";
      var staticUnit = String(p.priceOnly ? (g.priceUnit || "") : (p.unit != null ? p.unit : (g.priceUnit != null ? g.priceUnit : (catOf(g) === "Foodstuff savings" ? "monthly" : ""))));
      var staticUnits = { "/mo": "monthly", "/month": "monthly", "/wk": "weekly", "/week": "weekly", "/day": "daily" };
      if (Object.prototype.hasOwnProperty.call(staticUnits, staticUnit)) staticUnit = staticUnits[staticUnit];
      h.push('<p class="static-plan">' + (p.priceOnly ? esc(price) + (staticUnit ? " " + esc(staticUnit) : "") : esc(p.displayName || p.name) + (price ? ", " + esc(price) + (staticUnit ? " " + esc(staticUnit) : "") : "")) + '</p>');
      var alt = [p.weekly ? p.weekly + " weekly" : "", p.total || ""].filter(Boolean).join(", ");
      if (alt) h.push('<p>' + esc(alt) + '</p>');
      if (p.note) h.push('<p>' + esc(p.note) + '</p>');
      if (Array.isArray(p.items) && p.items.length && g.compactPackageItems && p.items.length > 4) {
        h.push('<p>' + esc(p.items.slice(0, 4).join(", ")) + '</p><details><summary>See all ' + p.items.length + ' items</summary><p>' + esc(p.items.slice(4).join(", ")) + '</p></details>');
      } else if (Array.isArray(p.items) && p.items.length) h.push('<ul>' + p.items.map(function (it) { return '<li>' + esc(it) + '</li>'; }).join("") + '</ul>');
    });
  }
  if (g.packagesNote && !/whatsapp/i.test(String(g.packagesNote))) h.push('<p class="packages-note">' + esc(g.packagesNote) + '</p>');
  var extras = listingExtras(g);
  if (extras.rules.length) {
    h.push((g.hideHowItWorksTitle ? '' : '<h2>' + esc(g.howItWorksTitle || "How it works") + '</h2>') + '<dl>' + extras.rules.filter(function (x) { return x && x.text; }).map(function (x) { return '<div>' + (x.label ? '<dt>' + esc(x.label) + '</dt>' : '') + '<dd>' + (x.tel ? '<a class="how-call" href="tel:' + esc(x.tel) + '">' + esc(x.text) + '</a>' : esc(x.text)) + '</dd></div>'; }).join("") + '</dl>');
  }
  if (extras.html) h.push(extras.html);
  if (g.terms) h.push('<p>Terms: ' + esc(g.terms) + '</p>');
  if (g.packagesNote && /whatsapp/i.test(String(g.packagesNote))) h.push('<p class="packages-note packages-note-near-cta">' + esc(g.packagesNote) + '</p>');
  if (g.whatsapp) h.push('<p><a class="cta-btn" href="https://wa.me/' + esc(waNumber(g.whatsapp)) + '" target="_blank" rel="noopener">Message ' + esc(g.name) + ' on WhatsApp</a></p>');
  h.push('<p>Payments go directly to the group.</p>');
  h.push('</div></article>');
  return h.join("\n");
}

function citySlugFor(g) {
  var c = String(g.city || "").toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "");
  return (PRICES.cities || []).some(function (x) { return x.slug === c; }) ? c : "";
}

function groupPage(home, g, slug) {
  var depth = g.preview && slug.indexOf("p/") === 0 ? 2 : 1;
  var html = rebase(home, depth);
  /* The festive announcement bar is for the homepage only */
  html = html.replace(/<script>\n\/\* Festive announcement bar[\s\S]*?<\/script>\n/, "");
  html = html.replace(/<div class="festive-bar"[\s\S]*?<\/div>\n\n/, "");
  var preview = !!g.preview;
  var url = SITE + slug + "/";
  var title = g.name + (g.city ? ", " + g.city : "") + " on Pamoni";
  var desc = groupDescription(g);
  var img = groupImage(g, slug);
  var size = imageSize(img);

  html = html.replace('<body id="top">', '<body id="top" class="single-group-mode' + (preview ? " preview-group-mode" : "") + '" data-root="../" data-page-group="' + esc(slug) + '">');
  html = html.replace(/<title>[^<]*<\/title>/, "<title>" + esc(title) + "</title>");
  html = setMeta(html, "name", "description", desc);
  html = setMeta(html, "name", "robots", preview ? "noindex, nofollow" : "index, follow");
  html = html.replace(/<link rel="canonical" href="[^"]*">/, '<link rel="canonical" href="' + esc(url) + '">');
  html = setMeta(html, "property", "og:title", title);
  html = setMeta(html, "property", "og:description", desc);
  html = setMeta(html, "property", "og:url", url);
  html = setMeta(html, "property", "og:image", SITE + img);
  html = setMeta(html, "property", "og:image:secure_url", SITE + img);
  html = setMeta(html, "property", "og:image:alt", g.name + (g.city ? ", " + g.city : ""));
  if (size) {
    html = setMeta(html, "property", "og:image:type", size.type);
    html = setMeta(html, "property", "og:image:width", String(size.w));
    html = setMeta(html, "property", "og:image:height", String(size.h));
  }
  html = setMeta(html, "name", "twitter:title", title);
  html = setMeta(html, "name", "twitter:description", desc);
  html = setMeta(html, "name", "twitter:image", SITE + img);

  /* Home structured data does not belong on a group page */
  html = html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\n?/, "");
  if (!preview) {
    var ld = {
      "@context": "https://schema.org",
      "@graph": [
        { "@type": "Organization", "@id": url + "#group", name: g.name, url: url, description: desc },
        { "@type": "BreadcrumbList", itemListElement: [
          { "@type": "ListItem", position: 1, name: "Pamoni", item: SITE },
          { "@type": "ListItem", position: 2, name: g.name, item: url }
        ] }
      ]
    };
    if (g.location || g.city) ld["@graph"][0].areaServed = g.location || g.city;
    if (Array.isArray(g.photos) && g.photos[0] && g.photos[0].src) ld["@graph"][0].image = SITE + g.photos[0].src;
    var org = ld["@graph"][0];
    if (g.city || g.state) {
      org.address = { "@type": "PostalAddress" };
      if (g.city) org.address.addressLocality = g.city;
      if (g.state) org.address.addressRegion = g.state;
      org.address.addressCountry = "NG";
    }
    /* Packages with the prices the page already shows */
    var offers = plansOf(g).map(function (pl) {
      var label = pl.monthly || pl.price || "";
      var n = amount(label);
      if (!pl.name || n == null) return null;
      var unit = pl.unit != null ? String(pl.unit) : String(g.priceUnit != null ? g.priceUnit : (catOf(g) === "Foodstuff savings" ? "/mo" : ""));
      unit = unit.trim();
      if (unit === "/mo") unit = "monthly"; else if (unit.charAt(0) === "/") unit = "per " + unit.slice(1);
      var offer = { "@type": "Offer", name: String(pl.name), price: n, priceCurrency: "NGN", url: url };
      var bits = [String(label) + (unit ? " " + unit : "")];
      if (pl.weekly) bits.push(String(pl.weekly) + " weekly");
      if (pl.total) bits.push(String(pl.total));
      offer.description = bits.join(", ");
      if (Array.isArray(pl.items) && pl.items.length) offer.itemOffered = { "@type": "Product", name: String(pl.name), description: pl.items.join(", ") };
      return offer;
    }).filter(Boolean);
    if (offers.length) org.hasOfferCatalog = { "@type": "OfferCatalog", name: g.plansTitle || "Packages", itemListElement: offers };
    org.parentOrganization = { "@type": "Organization", "@id": SITE + "#organization", name: "Pamoni", url: SITE };
    html = html.replace("</head>", '<script type="application/ld+json">\n' + JSON.stringify(ld, null, 2).replace(/</g, "\\u003c") + "\n<\/script>\n</head>");
  }

  if (preview) {
    var own = { LIVE_GROUPS: [], PREVIEW_GROUPS: [g] };
    ["PAMONI_CATEGORIES", "PAMONI_CATEGORY_CHIPS", "PAMONI_CATEGORY_ALIASES", "PAMONI_CITIES", "PAMONI_SELLER_CATEGORIES"].forEach(function (k) {
      if (gw[k] !== undefined) own[k] = gw[k];
    });
    var embedded = "<script>" + Object.keys(own).map(function (k) { return "window." + k + "=" + safeJSON(own[k]) + ";"; }).join("") + "<\/script>";
    var dataTag = /<script src="(?:\.\.\/)+data\/groups\.js[^"]*"[^>]*><\/script>/;
    if (!dataTag.test(html)) throw new Error("Could not replace shared group data on preview page.");
    html = html.replace(dataTag, function () { return embedded; });
  }

  /* The home hero heading must not be a second H1 here. It is hidden on group pages anyway. */
  html = html.replace(/<h1 id="hero-title">([\s\S]*?)<\/h1>/, '<p class="hero-title-copy" id="hero-title">$1</p>');

  html = html.replace('<section class="single-group" id="single-group" aria-label="Group listing" hidden>', '<section class="single-group" id="single-group" aria-label="Group listing">');
  var crumbHTML = '<nav class="crumbs group-crumbs" aria-label="Breadcrumb"><a href="../">Pamoni<span class="crumb-sep" aria-hidden="true"></span></a><a href="../#groups">Find sellers and groups<span class="crumb-sep" aria-hidden="true"></span></a><span class="crumb-item"><span aria-current="page">' + esc(g.name) + '</span></span></nav>';
  html = html.replace('<div class="single-group-inner">', '<div class="single-group-inner">\n      ' + crumbHTML);
  html = html.replace('<div class="single-group-card" id="single-group-card"></div>', '<div class="single-group-card" id="single-group-card">' + staticListing(g) + '</div>');
  if (g.verified === false) {
    html = html.replace(/<p class="single-group-note">[\s\S]*?<\/p>/, '<p class="single-group-note"><span>Payments go directly to the Organizer, never to Pamoni.</span></p>');
  }
  var LUCIDE = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  var ICON_USERS = '<svg class="more-icon" ' + LUCIDE + '><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>';
  var ICON_TAG = '<svg class="more-icon" ' + LUCIDE + '><path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/></svg>';
  var ICON_CHEVRON = '<svg class="more-chevron" ' + LUCIDE + '><path d="m9 18 6-6-6-6"/></svg>';
  function moreRow(href, icon, label, sub) {
    return '<li><a class="more-row" href="' + href + '">' + icon +
      '<span class="more-text"><span class="more-label">' + label + '</span>' + (sub ? '<span class="more-sub">' + sub + '</span>' : '') + '</span>' +
      ICON_CHEVRON + '</a></li>';
  }
  var ZONES = {
    "South South": ["Rivers", "Bayelsa", "Akwa Ibom", "Cross River", "Delta", "Edo"],
    "South East": ["Abia", "Anambra", "Ebonyi", "Enugu", "Imo"],
    "South West": ["Ekiti", "Lagos", "Ogun", "Ondo", "Osun", "Oyo"],
    "North Central": ["Benue", "Kogi", "Kwara", "Nasarawa", "Niger", "Plateau", "FCT"],
    "North East": ["Adamawa", "Bauchi", "Borno", "Gombe", "Taraba", "Yobe"],
    "North West": ["Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi", "Sokoto", "Zamfara"]
  };
  var NEIGHBOURS = {
    "Rivers": ["Bayelsa", "Akwa Ibom", "Imo", "Abia"],
    "Bayelsa": ["Rivers", "Delta"],
    "Akwa Ibom": ["Rivers", "Cross River", "Abia"],
    "Cross River": ["Akwa Ibom", "Benue", "Ebonyi", "Abia"],
    "Delta": ["Bayelsa", "Edo", "Anambra", "Imo", "Ondo"],
    "Edo": ["Delta", "Ondo", "Kogi", "Anambra"],
    "Abia": ["Imo", "Rivers", "Akwa Ibom", "Cross River", "Ebonyi", "Anambra"],
    "Imo": ["Abia", "Rivers", "Anambra", "Delta"],
    "Anambra": ["Imo", "Abia", "Enugu", "Delta", "Edo", "Kogi"],
    "Enugu": ["Anambra", "Ebonyi", "Benue", "Kogi", "Abia"],
    "Ebonyi": ["Enugu", "Abia", "Cross River", "Benue"],
    "Lagos": ["Ogun"],
    "Ogun": ["Lagos", "Oyo", "Osun", "Ondo"],
    "Oyo": ["Ogun", "Osun", "Kwara", "Ondo"],
    "Osun": ["Oyo", "Ogun", "Ondo", "Ekiti", "Kwara"],
    "Ondo": ["Osun", "Ekiti", "Edo", "Delta", "Ogun", "Kogi"],
    "Ekiti": ["Ondo", "Osun", "Kwara", "Kogi"],
    "FCT": ["Niger", "Nasarawa", "Kaduna"],
    "Niger": ["FCT", "Kaduna", "Kebbi", "Kwara", "Kogi"],
    "Kogi": ["FCT", "Niger", "Kwara", "Edo", "Ondo", "Ekiti", "Enugu", "Anambra", "Benue", "Nasarawa"],
    "Kwara": ["Niger", "Kogi", "Oyo", "Osun", "Ekiti"],
    "Benue": ["Nasarawa", "Kogi", "Enugu", "Ebonyi", "Cross River", "Taraba"],
    "Nasarawa": ["FCT", "Kaduna", "Plateau", "Benue", "Kogi"],
    "Plateau": ["Bauchi", "Kaduna", "Nasarawa", "Taraba"],
    "Kaduna": ["Kano", "Katsina", "Zamfara", "Niger", "FCT", "Nasarawa", "Plateau", "Bauchi"],
    "Kano": ["Kaduna", "Katsina", "Jigawa", "Bauchi"],
    "Katsina": ["Kano", "Kaduna", "Zamfara", "Jigawa"],
    "Jigawa": ["Kano", "Katsina", "Yobe", "Bauchi"],
    "Kebbi": ["Sokoto", "Zamfara", "Niger"],
    "Sokoto": ["Kebbi", "Zamfara"],
    "Zamfara": ["Sokoto", "Kebbi", "Niger", "Kaduna", "Katsina"],
    "Bauchi": ["Jigawa", "Kano", "Kaduna", "Plateau", "Taraba", "Gombe", "Yobe"],
    "Gombe": ["Bauchi", "Yobe", "Borno", "Adamawa", "Taraba"],
    "Yobe": ["Jigawa", "Bauchi", "Gombe", "Borno"],
    "Borno": ["Yobe", "Gombe", "Adamawa"],
    "Adamawa": ["Borno", "Gombe", "Taraba"],
    "Taraba": ["Adamawa", "Gombe", "Bauchi", "Plateau", "Benue"]
  };
  function stateOf(o) {
    var st = String(o.state || (o.states && o.states[0]) || "").trim();
    if (st === "Abuja" || st === "FCT Abuja") return "FCT";
    return st;
  }
  function zoneOf(st) {
    var keys = Object.keys(ZONES);
    for (var i = 0; i < keys.length; i++) if (ZONES[keys[i]].indexOf(st) !== -1) return keys[i];
    return "";
  }
  function nearRank(base, other) {
    var a = stateOf(base), b = stateOf(other);
    if (a && b && a.toLowerCase() === b.toLowerCase()) return 0;
    var neighbours = NEIGHBOURS[a] || [];
    if (b && neighbours.indexOf(b) !== -1) return 1;
    if (a && b && zoneOf(a) && zoneOf(a) === zoneOf(b)) return 1;
    return 2;
  }
  function hasPhoto(o) {
    var list = (o.photos || []).filter(function (p) { return p && p.src && !p.flyer && !/flyer/i.test(String(p.src)); });
    return list.length > 0;
  }
  function updatedTime(o) {
    var t = Date.parse(o.updatedAt || o.updated || "");
    return isNaN(t) ? 0 : t;
  }
  var THUMBS = {
    "assets/groups/chilee-storeroom.jpg": "assets/directory/chilee.webp",
    "assets/mimi/mimi-haul-1.jpg": "assets/directory/mimi.webp",
    "assets/groups/rewagold-sharing-1.jpg": "assets/directory/rewagold.webp",
    "assets/groups/victory-stockfish-heads-tied.jpg": "assets/directory/victory.webp"
  };
  function listPhoto(o) {
    var list = (o.photos || []).filter(function (p) { return p && p.src && !p.flyer && !/flyer/i.test(String(p.src)); });
    if (slugify(o) === "victory") {
      var preferred = list.filter(function (p) { return p.src === "assets/groups/victory-stockfish-heads-tied.jpg"; })[0];
      if (preferred) return preferred.src;
    }
    var flyerThumbs = { "vee-foodstuffs": "assets/directory/vee.webp", "rukkies": "assets/directory/rukkies.webp" };
    return list.length ? list[0].src : (flyerThumbs[slugify(o)] || "");
  }
  function initialsOf(o) {
    if (o.initials) return String(o.initials);
    var w = String(o.name || "").replace(/[^\w\s]/g, " ").trim().split(/\s+/);
    return (w.length > 1 ? w[0].charAt(0) + w[1].charAt(0) : (w[0] || "").slice(0, 2)).toUpperCase();
  }
  function placeOf(o) {
    var city = String(o.city || "").trim(), st = String(o.state || (o.states && o.states[0]) || "").trim();
    if (city && st && city.toLowerCase() !== st.toLowerCase()) return city + ", " + st;
    return city || st || String(o.location || "");
  }
  var SEAL = '<svg class="verified-seal" viewBox="0 0 24 24" aria-hidden="true"><path class="seal-shape" d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/><path class="seal-check" d="m9 12 2 2 4-4"/></svg>';
  function relatedRow(o) {
    var os = slugify(o);
    var src = listPhoto(o);
    var ini = esc(initialsOf(o));
    var image = src
      ? '<img src="../' + esc(THUMBS[src] || src) + '" alt="" width="64" height="64" loading="lazy" decoding="async" data-initials="' + ini + '">'
      : '<span aria-hidden="true">' + ini + '</span>';
    var verified = o.verified !== false;
    var tag = verified ? '<span class="pl-tag pl-verified">' + SEAL + 'Verified</span>'
      : (o.tag ? '<span class="pl-tag pl-founding">' + esc(o.tag) + '</span>' : "");
    var cat = catOf(o) || (o.isSeller ? "Seller" : "Group");
    return '<li class="pl-item"><a class="pl-row" data-group="' + esc(os) + '" href="../' + esc(os) + '/">' +
      '<span class="pl-thumb">' + image + '</span>' +
      '<span class="pl-main"><span class="pl-name">' + esc(o.name) + '</span>' +
      '<span class="pl-place">' + esc(placeOf(o)) + '</span>' +
      '<span class="pl-type">' + esc(cat) + '</span></span>' +
      '<span class="pl-side"><span></span>' + tag + '</span>' +
      '</a></li>';
  }
  var more = [];
  if (!preview) {
    var related = LIVE.filter(function (o) { return slugify(o) !== slug; }).map(function (o, i) { return { o: o, i: i }; });
    related.sort(function (a, b) {
      var near = nearRank(g, a.o) - nearRank(g, b.o);
      if (near) return near;
      var verified = Number(b.o.verified !== false) - Number(a.o.verified !== false);
      if (verified) return verified;
      var photos = Number(hasPhoto(b.o)) - Number(hasPhoto(a.o));
      if (photos) return photos;
      var updated = updatedTime(b.o) - updatedTime(a.o);
      if (updated) return updated;
      return a.i - b.i;
    });
    more = related.slice(0, 3).map(function (e) { return relatedRow(e.o); });
  }
  var findHref = depth === 2 ? '../../find' : '../find';
  var moreHTML = '<section class="group-more" aria-labelledby="more-on-pamoni">' +
    '<h2 class="group-more-title" id="more-on-pamoni">More on Pamoni</h2>' +
    (more.length ? '<ul class="pl-list more-related">' + more.join("") + '</ul>' : '') +
    '<a class="more-all" href="' + findHref + '">See all sellers and groups</a>' +
    '</section>';
  html = html.replace(/<div class="single-group-links">[\s\S]*?<\/div>/, moreHTML);
  /* Standalone listing page: drop the hidden home page sections and the find sheet, keep the listing, claim and verify sheets */
  var heroAt = html.indexOf('\n  <section class="hero"');
  var mainEnd = html.indexOf('</main>');
  if (heroAt > -1 && mainEnd > heroAt) html = html.slice(0, heroAt) + '\n' + html.slice(mainEnd);
  var fsAt = html.indexOf('<div class="sheet-root" id="find-sheet"');
  var vsAt = html.indexOf('<div class="sheet-root" id="verify-sheet"');
  if (fsAt > -1 && vsAt > fsAt) html = html.slice(0, fsAt) + html.slice(vsAt);
  if (g.isSeller) {
    html = html.replace(/(app\.js\?v=)[0-9a-z]+/g, "$120261231ap");
    html = html.replace('<p>Payments go directly to the group.</p>', '<p>Payments go directly to the seller.</p>');
  }
  if (g.compactProducts) {
    html = html.replace('</head>', "<style>.listing-detail .plans{grid-template-columns:repeat(2,minmax(0,1fr));align-items:stretch}\n.listing-detail .plans .plan-item{display:flex;min-width:0}\n.listing-detail .plans .plan{width:100%;height:100%;display:flex;align-items:center;padding:8px 10px;min-height:46px;column-gap:0}\n.listing-detail .plans .plan .plan-name{font-size:.875rem;overflow-wrap:break-word}\n.listing-detail .plans .plan .plan-price:empty,.listing-detail .plans .plan .plan-total:empty{display:none}\n.listing-detail .plans .plan[aria-pressed=\"true\"]{padding-right:26px}\n.listing-detail .how-row dt:empty{display:none}\n@media(min-width:640px){\n.listing-detail .plans{grid-template-columns:repeat(3,minmax(0,1fr))}\n.listing-detail .info-strip[data-facts=\"4\"]{grid-template-columns:minmax(0,.9fr) minmax(0,.8fr) minmax(0,1.4fr) minmax(0,1fr)}\n.listing-detail .how-row,.listing-detail .info-item{overflow-wrap:break-word}\n}</style>\n</head>");
  }
  if (depth === 2) {
    html = html.replace(/\b(href|src|data-root)="\.\.\/(?!\.\.\/)/g, '$1="../../');
  }
  return "<!-- Built by scripts/build-group-pages.js from data/groups.js and index.html. Edit those, then rebuild. -->\n" + html;
}

/* ---------------- Prices ---------------- */
var PRICES = loadWindow("data/prices.js").PAMONI_PRICES || { cities: [], prices: [] };

function dayNumber(d) {
  var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(d || ""));
  return m ? Math.floor(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5) : null;
}
function todayLagos() {
  var now = new Date(Date.now() + 3600e3);
  return Math.floor(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) / 864e5);
}
function priceOk(r) {
  var lo = parseFloat(String(r.low == null ? "" : r.low).replace(/[^\d.]/g, ""));
  var hi = parseFloat(String(r.high == null ? "" : r.high).replace(/[^\d.]/g, ""));
  return (lo > 0) || (hi > 0);
}
function cityRows(slug) {
  var stale = Number(PRICES.staleDays) > 0 ? Number(PRICES.staleDays) : 7;
  var now = todayLagos();
  return (PRICES.prices || []).filter(function (r) {
    if (!r || String(r.city || "").trim().toLowerCase() !== slug || !String(r.item || "").trim() || !priceOk(r)) return false;
    var dn = dayNumber(r.date);
    return dn != null && now - dn <= stale && dn - now <= 1;
  });
}
function cityState(slug) {
  var rows = cityRows(slug);
  var sellers = {};
  rows.forEach(function (r) { var s = String(r.seller || "").trim().toLowerCase(); if (s) sellers[s] = true; });
  var latest = "";
  rows.forEach(function (r) { if (String(r.date) > latest) latest = String(r.date); });
  var n = Object.keys(sellers).length;
  return { rows: rows.length, sellers: n, indexable: rows.length > 0 && n >= (Number(PRICES.minSellersToIndex) || 3), latest: latest };
}

var WA_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.876 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.693.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413"/></svg>';

function priceShell(opts) {
  var v = assetVersion();
  var root = opts.root;
  var url = SITE + opts.path;
  var L = [
    "<!DOCTYPE html>", '<html lang="en">', "<head>",
    '<meta charset="utf-8">',
    "<!-- Built by scripts/build-group-pages.js. Edit data/prices.js, then rebuild. -->",
    "<!-- Cookieless GoatCounter analytics, loaded by analytics.js -->",
    '<script src="' + root + 'analytics.js?v=' + v + '" defer><\/script>',
    '<script src="' + root + 'contact-email.js?v=' + v + '" defer><\/script>',
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">',
    '<meta name="color-scheme" content="light">',
    "<title>" + esc(opts.title) + "</title>",
    '<meta name="description" content="' + esc(opts.desc) + '">',
    '<meta name="theme-color" content="#0B3B2E">',
    '<meta name="robots" content="' + (opts.indexable ? "index, follow" : "noindex, follow") + '">',
    '<link rel="canonical" href="' + esc(url) + '">',
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="Pamoni">',
    '<meta property="og:title" content="' + esc(opts.title) + '">',
    '<meta property="og:description" content="' + esc(opts.desc) + '">',
    '<meta property="og:url" content="' + esc(url) + '">',
    '<meta property="og:image" content="' + SITE + 'assets/og-image.png">',
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    '<meta name="twitter:card" content="summary_large_image">',
    '<meta name="twitter:site" content="@usepamoni">',
    '<meta name="twitter:title" content="' + esc(opts.title) + '">',
    '<meta name="twitter:description" content="' + esc(opts.desc) + '">',
    '<meta name="twitter:image" content="' + SITE + 'assets/og-image.png">',
    '<link rel="icon" href="' + root + 'assets/favicon.svg" type="image/svg+xml">',
    '<link rel="icon" href="' + root + 'assets/favicon-32.png" type="image/png" sizes="32x32">',
    '<link rel="icon" href="' + root + 'assets/icon-192.png" type="image/png" sizes="192x192">',
    '<link rel="apple-touch-icon" href="' + root + 'assets/apple-touch-icon.png" sizes="180x180">',
    '<link rel="manifest" href="' + root + 'site.webmanifest">',
    '<link rel="preload" href="' + root + 'assets/jakarta-var.woff2" as="font" type="font/woff2" crossorigin>',
    '<link rel="preload" href="' + root + 'assets/inter-var.woff2" as="font" type="font/woff2" crossorigin>',
    '<link rel="stylesheet" href="' + root + 'styles.css?v=' + v + '">'
  ];
  if (opts.ld) L.push('<script type="application/ld+json">\n' + JSON.stringify(opts.ld, null, 2).replace(/</g, "\\u003c") + "\n<\/script>");
  L.push('<script src="' + root + 'data/prices.js?v=' + v + '" defer><\/script>');
  L.push('<script src="' + root + 'prices-view.js?v=' + v + '" defer><\/script>');
  L.push("</head>");
  L.push('<body data-root="' + root + '" data-price-page="' + esc(opts.page) + '">');
  L.push('<a class="skip-link" href="#main">Skip to content</a>');
  L.push('<header class="site-header"><div class="container header-inner">');
  L.push('  <a class="brand" href="' + root + '" aria-label="Pamoni home"><img src="' + root + 'assets/pamoni-pfp-1-together-p.svg" alt="" width="36" height="36" class="brand-mark"><span class="brand-name">Pamoni</span></a>');
  L.push('  <a class="legal-back" href="' + root + 'find">Find sellers and groups</a>');
  L.push("</div></header>");
  L.push('<main id="main" class="prices-page"><div class="prices-inner">');
  L.push(opts.body);
  L.push("</div></main>");
  L.push('<footer class="site-footer"><div class="container footer-inner">');
  L.push('  <div class="footer-brand"><a class="brand" href="' + root + '" aria-label="Pamoni home"><img src="' + root + 'assets/pamoni-pfp-1-together-p.svg" alt="" width="32" height="32" class="brand-mark" loading="lazy"><span class="brand-name">Pamoni</span></a>');
  L.push('  <p class="footer-disclaimer">Pamoni helps people find fresh food, trusted sellers and food groups near them. Payments go directly to each seller or group.</p></div>');
  L.push('  <nav class="footer-nav" aria-label="Footer">');
  L.push('    <a href="' + root + 'prices/">Prices</a><a href="' + root + 'find">Find sellers and groups</a><a href="' + root + 'verify/">How we verify</a><a href="' + root + 'terms/">Terms</a><a href="' + root + 'privacy/">Privacy</a>');
  L.push('    <span class="footer-contact">');
  L.push('      <span class="footer-social">');
  L.push('        <a class="footer-social-link" href="https://x.com/usepamoni" target="_blank" rel="noopener" aria-label="Pamoni on X"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z"/></svg></a>');
  L.push('        <a class="footer-social-link" href="https://www.instagram.com/pamoni_/" target="_blank" rel="noopener" aria-label="Pamoni on Instagram"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077"/></svg></a>');
  L.push('      </span>');
  L.push('      <a class="email-link" href="https://wa.me/PAMONI_CONTACT" data-email>Email us</a>');
  L.push('    </span>');
  L.push("  </nav></div>");
  L.push('  <div class="container footer-bottom"><p>&copy; 2026 Pamoni</p></div>');
  L.push("</footer></body></html>");
  return L.join("\n") + "\n";
}

function everyText(city) { return String((city && city.updateEvery) || "each morning"); }

function joinButtons(cityName, root) {
  var text = "Hi Pamoni, I sell foodstuff in " + cityName + " and would like to send my prices.";
  return '<div class="hero-actions">' +
    '<a class="btn-wa" data-join-wa href="https://wa.me/PAMONI_CONTACT?text=' + encodeURIComponent(text) + '" target="_blank" rel="noopener">' + WA_ICON + 'Send prices on WhatsApp</a>' +
    '<a class="btn btn-outline" href="' + root + '#list-group">Fill the form instead</a>' +
    '</div>';
}

function cityLinkList(except, prefix) {
  return '<ul class="city-cards" id="city-cards">' + (PRICES.cities || []).filter(function (c) { return c.slug !== except; }).map(function (c) {
    var has = cityState(c.slug).rows;
    return '<li><a class="city-card" href="' + prefix + esc(c.slug) + '/"><strong><span class="sr-only">Food prices in </span>' + esc(c.name) + '</strong>' + (has ? '<span>See prices</span>' : '') + '</a></li>';
  }).join("") + "</ul>";
}

/* Buyer price alert signup, shown only while a city has no prices */
function alertHTML(city, st) {
  var n = esc(city.name);
  var wa = "https://wa.me/PAMONI_CONTACT?text=" + encodeURIComponent("Hi Pamoni, please send me " + city.name + " food prices when they go live.");
  return [
    '<section class="price-alert" id="price-alert" aria-labelledby="price-alert-title"' + (st.rows ? " hidden" : "") + '>',
    '  <h2 id="price-alert-title">Want ' + n + ' prices on WhatsApp?</h2>',
    '  <p>Leave your WhatsApp number and we will message you the morning ' + n + ' prices go live.</p>',
    '  <form class="alert-form" id="alert-form" novalidate>',
    '    <input class="hp-field" type="text" name="botcheck" id="alert-honey" tabindex="-1" autocomplete="off" aria-hidden="true">',
    '    <div class="field">',
    '      <label for="alert-wa">WhatsApp number</label>',
    '      <input id="alert-wa" name="whatsapp" type="tel" inputmode="tel" autocomplete="tel" placeholder="0803 000 0000" required aria-describedby="e-alert-wa">',
    '      <p class="error" id="e-alert-wa" hidden></p>',
    '    </div>',
    '    <button class="btn btn-pine btn-block" type="submit" id="alert-btn">Notify me on WhatsApp</button>',
    '  </form>',
    '  <p class="alert-done" id="alert-done" role="status" tabindex="-1" hidden></p>',
    '  <p class="alert-fail" id="alert-fail" role="alert" hidden>We could not sign you up right now. <a href="' + wa + '" target="_blank" rel="noopener" data-alert-wa>Ask on WhatsApp instead</a></p>',
    '</section>'
  ].join("\n    ");
}

function paidFormHTML(presetSlug) {
  var opts = '<option value="">Choose a city</option>' + (PRICES.cities || []).map(function (c) {
    return '<option value="' + esc(c.slug) + '"' + (c.slug === presetSlug ? " selected" : "") + ">" + esc(c.name) + "</option>";
  }).join("");
  return [
    '<section class="price-paid" id="paid" aria-labelledby="paid-title">',
    '  <h2 id="paid-title">What did you pay today?</h2>',
    '  <p class="price-paid-lead">We check every price before it shows here.</p>',
    '  <form class="paid-form" id="paid-form" novalidate>',
    '    <input class="hp-field" type="text" name="botcheck" id="paid-honey" tabindex="-1" autocomplete="off" aria-hidden="true">',
    '    <div class="paid-grid">',
    '      <div class="field"><label for="paid-item">Item</label><input id="paid-item" name="item" type="text" autocomplete="off" placeholder="Rice, tomatoes, garri" required aria-describedby="e-paid-item"><p class="error" id="e-paid-item" hidden></p></div>',
    '      <div class="field"><label for="paid-unit">Unit <span class="opt">(optional)</span></label><input id="paid-unit" name="unit" type="text" autocomplete="off" placeholder="50kg bag, basket, paint bucket"></div>',
    '      <div class="field"><label for="paid-price">Price you paid (naira)</label><input id="paid-price" name="price" type="text" inputmode="decimal" autocomplete="off" placeholder="4500" required aria-describedby="e-paid-price"><p class="error" id="e-paid-price" hidden></p></div>',
    '      <div class="field"><label for="paid-market">Market <span class="opt">(optional)</span></label><input id="paid-market" name="market" type="text" autocomplete="off" placeholder="Mile 12, Wuse market"></div>',
    '      <div class="field"><label for="paid-city">City</label><select id="paid-city" name="city" required aria-describedby="e-paid-city">' + opts + '</select><p class="error" id="e-paid-city" hidden></p></div>',
    '    </div>',
    '    <button class="btn btn-pine" type="submit" id="paid-btn">Send price</button>',
    '  </form>',
    '  <p class="alert-done" id="paid-done" role="status" tabindex="-1" hidden></p>',
    '  <p class="alert-fail" id="paid-fail" role="alert" hidden>We could not send your price right now. <a href="https://wa.me/PAMONI_CONTACT?text=' + encodeURIComponent("Hi Pamoni, I want to share a food price I paid today.") + '" target="_blank" rel="noopener">Send it on WhatsApp instead</a></p>',
    '</section>'
  ].join("\n    ");
}

function sellerLine(city, root) {
  var text = "Hi Pamoni, I sell food in " + city.name + " and would like to send my prices.";
  return '<p class="price-seller-ask">Sell food in ' + esc(city.name) + '? <a data-join-wa href="https://wa.me/PAMONI_CONTACT?text=' + encodeURIComponent(text) + '" target="_blank" rel="noopener">Send us your prices</a> or <a href="' + root + '#list-group">fill the form</a>.</p>';
}

function cityPage(city) {
  var st = cityState(city.slug);
  var root = "../../";
  var url = SITE + "prices/" + city.slug + "/";
  var n = esc(city.name);
  var title = "Food prices in " + city.name + " | Pamoni";
  var desc = "Weekly food prices in " + city.name + " from sellers, Organizers and shoppers, shown as a range with the number of reports and the date.";
  var waAlert = "https://wa.me/PAMONI_CONTACT?text=" + encodeURIComponent("Hi Pamoni, please send me " + city.name + " food prices when they start.");
  var body = [
    '<nav class="crumbs" aria-label="Breadcrumb"><a href="' + root + '">Pamoni</a><span class="crumb-item"><span class="crumb-sep" aria-hidden="true"></span><a href="../">Prices</a></span><span class="crumb-item"><span class="crumb-sep" aria-hidden="true"></span><span aria-current="page">' + n + '</span></span></nav>',
    "<h1>Food prices in " + n + "</h1>",
    '<div id="price-filled"' + (st.rows ? "" : " hidden") + '>',
    '  <p class="prices-updated" id="price-updated"></p>',
    '  <div class="prices-block"><ul class="price-list" id="price-rows"></ul>',
    '  <p class="price-note">Ranges from sellers, Organizers and shoppers. Confirm on WhatsApp before you pay.</p></div>',
    '  <div class="prices-block" id="price-sellers-wrap" hidden><div class="seller-cards" id="price-sellers"></div></div>',
    '  <p class="price-report" id="price-report"><a href="https://wa.me/PAMONI_CONTACT?text=' + encodeURIComponent("Hi Pamoni, I want to report a wrong price on the " + city.name + " prices page.") + '" target="_blank" rel="noopener">Report a wrong price</a></p>',
    "</div>",
    '<div class="price-empty" id="price-empty"' + (st.rows ? " hidden" : "") + '>',
    '  <p class="price-empty-line">Weekly ' + n + ' prices start in January.</p>',
    '  <form class="alert-form" id="alert-form" novalidate>',
    '    <input class="hp-field" type="text" name="botcheck" id="alert-honey" tabindex="-1" autocomplete="off" aria-hidden="true">',
    '    <div class="field">',
    '      <label for="alert-wa">WhatsApp number</label>',
    '      <input id="alert-wa" name="whatsapp" type="tel" inputmode="tel" autocomplete="tel" placeholder="0803 000 0000" required aria-describedby="e-alert-wa">',
    '      <p class="error" id="e-alert-wa" hidden></p>',
    '    </div>',
    '    <button class="btn btn-pine btn-block" type="submit" id="alert-btn">Get ' + n + ' prices on WhatsApp</button>',
    '  </form>',
    '  <p class="alert-done" id="alert-done" role="status" tabindex="-1" hidden></p>',
    '  <p class="alert-fail" id="alert-fail" role="alert" hidden>We could not sign you up right now. <a href="' + waAlert + '" target="_blank" rel="noopener" data-alert-wa>Ask on WhatsApp instead</a></p>',
    sellerLine(city, root),
    "</div>",
    paidFormHTML(city.slug),
    '<div class="prices-block"><h2>Other cities</h2>' + cityLinkList(city.slug, "../") + "</div>"
  ].join("\n    ");
  var ld = null;
  if (st.indexable) {
    ld = { "@context": "https://schema.org", "@graph": [
      { "@type": "Dataset", name: "Weekly food prices in " + city.name, description: desc, url: url, dateModified: st.latest || undefined, spatialCoverage: { "@type": "Place", name: city.name + ", Nigeria" }, creator: { "@type": "Organization", name: "Pamoni", url: SITE } },
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Pamoni", item: SITE },
        { "@type": "ListItem", position: 2, name: "Prices", item: SITE + "prices/" },
        { "@type": "ListItem", position: 3, name: city.name, item: url }
      ] }
    ] };
  }
  return priceShell({ root: root, path: "prices/" + city.slug + "/", page: city.slug, title: title, desc: desc, indexable: st.indexable, body: body, ld: ld });
}

function pricesHome() {
  var anyRows = (PRICES.cities || []).some(function (c) { return cityState(c.slug).rows > 0; });
  var anyIndexable = (PRICES.cities || []).some(function (c) { return cityState(c.slug).indexable; });
  var body = [
    '<nav class="crumbs" aria-label="Breadcrumb"><a href="../">Pamoni</a><span class="crumb-item"><span class="crumb-sep" aria-hidden="true"></span><span aria-current="page">Prices</span></span></nav>',
    "<h1>Food prices by city</h1>",
    (anyRows ? '<p class="prices-intro">Weekly price ranges from sellers, Organizers and shoppers.</p>' : '<p class="prices-intro">Weekly prices from sellers, Organizers and shoppers start in January.</p>'),
    cityLinkList("", ""),
    paidFormHTML("")
  ].join("\n    ");
  return priceShell({ root: "../", path: "prices/", page: "all", title: "Food prices by city in Nigeria | Pamoni", desc: "Weekly food prices in Lagos, Abuja, Port Harcourt, Benin City, Calabar and Uyo, from sellers, Organizers and shoppers.", indexable: anyIndexable, body: body, ld: null });
}

function findPage() {
  var v = assetVersion();
  var root = "../";
  var body = [
    '<div class="pl-head"><h1>Sellers and groups</h1></div>',
    '<div id="pl-controls" class="pl-controls">',
    '<form id="pl-form" role="search" action="/find" method="get"><label class="search"><span class="sr-only">Search by name or food item</span><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg><input type="search" id="pl-search" name="q" placeholder="Search by name or food item" autocomplete="off" enterkeyhint="search"></label></form>',
    '<div class="pl-control-line">',
    '<div class="pl-switch" role="group" aria-label="Show groups or sellers"><button type="button" data-type="all" aria-pressed="true">All</button><button type="button" data-type="groups" aria-pressed="false">Groups</button><button type="button" data-type="sellers" aria-pressed="false">Sellers</button></div>',
    '<button type="button" class="pl-verified-toggle" id="pl-verified" aria-pressed="false"><svg class="verified-seal" viewBox="0 0 24 24" aria-hidden="true"><path class="seal-shape" d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/><path class="seal-check" d="m9 12 2 2 4-4"/></svg><span>Verified</span></button>',
    '</div>',
    '<label class="pl-state-wrap" for="pl-state"><svg class="icon pl-state-pin" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg><select id="pl-state" aria-label="State"><option value="All">All states</option></select><svg class="icon pl-state-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg></label>',
    '</div>',
    '<div class="pl-count-row"><p class="pl-count" id="pl-count" role="status" aria-live="polite"></p><button type="button" class="pl-count-clear" id="pl-count-clear" aria-label="Clear all filters" aria-controls="pl-results" hidden>Clear</button></div>',
    '<div id="pl-results" aria-busy="true">LOADING</div>'.replace("LOADING", '<div class="pl-loading" role="status"><span class="sr-only">Loading sellers and groups</span><div class="pl-skeleton" aria-hidden="true"><i></i><span><b></b><b></b></span></div><div class="pl-skeleton" aria-hidden="true"><i></i><span><b></b><b></b></span></div><div class="pl-skeleton" aria-hidden="true"><i></i><span><b></b><b></b></span></div></div>'),
    '<noscript><p class="pl-empty">Turn on JavaScript to search and filter sellers and groups. You can also <a href="../#groups">visit the Pamoni home page</a>.</p></noscript>'
  ].join("\n");
  var html = priceShell({
    root: root, path: "find/", title: "Find food sellers and groups in Nigeria | Pamoni",
    desc: "Search food sellers and foodstuff savings groups on Pamoni by name, food item or state.",
    indexable: true, page: "find", body: body
  });
  html = html.replace("<!-- Built by scripts/build-group-pages.js. Edit data/prices.js, then rebuild. -->", "<!-- Built by scripts/build-group-pages.js. Edit data/groups.js, then rebuild. -->");
  html = html.split("\n").filter(function (line) { return line.indexOf('src="../data/prices.js') === -1 && line.indexOf('src="../prices-view.js') === -1; }).join("\n");
  html = html.replace("</head>",
    '<script src="../data/directory.js?v=' + v + '" defer></script>\n' +
    '<script src="../directory.js?v=' + v + '" defer></script>\n' +
    '<script src="../find.js?v=' + v + '" defer></script>\n</head>');
  html = html.replace('<a class="legal-back" href="../find">Find sellers and groups</a>', '<a class="legal-back" href="../">Pamoni home</a>');
  html = html.replace('<main id="main" class="prices-page"><div class="prices-inner">', '<main id="main" class="find-page"><div class="container find-inner">');
  html = html.split('href="../#groups">Find sellers and groups</a>').join('href="../find">Find sellers and groups</a>');
  return html;
}

function directoryData() {
  var out = LIVE.filter(function (g) { return !g.preview; }).map(function (g) {
    var o = {};
    ["name","slug","initials","tag","verified","category","isSeller","city","state","states","location","country","region","coverage","priceUnit","updatedAt","updated"].forEach(function (k) {
      if (g[k] !== undefined) o[k] = g[k];
    });
    o.slug = slugify(g);
    o.plans = plansOf(g).map(function (p) {
      var q = {};
      ["name","displayName","monthly","price","unit","items"].forEach(function (k) { if (p[k] !== undefined) q[k] = p[k]; });
      return q;
    });
    o.photos = (g.photos || []).filter(function (p) { return p && p.src && !p.flyer; }).map(function (p) { return { src: p.src }; });
    return o;
  });
  return "/* Generated public directory. Live listings only. */\nwindow.PAMONI_DIRECTORY = " + JSON.stringify(out) + ";\n";
}

(function encodeGroupContacts() {
  var source = read("data/groups.js");
  var at = source.indexOf("window.PAMONI_CATEGORIES");
  if (at === -1) return;
  var tail = source.slice(at).replace(/(["']?)(whatsapp|tel)\1(\s*:\s*)(["'])([^"']+)\4/g, function (all, quote, key, sep, q, value) {
    if (value.indexOf("enc:") === 0) return all;
    return quote + key + quote + sep + q + "enc:" + encodeContact(value) + q;
  });
  write("data/groups.js", source.slice(0, at) + tail);
})();

(function encodePriceContacts() {
  var source = read("data/prices.js");
  var at = source.indexOf("window.PAMONI_PRICES");
  if (at === -1) return;
  var tail = source.slice(at).replace(/(["']?)whatsapp\1(\s*:\s*)(["'])([^"']+)\3/g, function (all, quote, sep, q, value) {
    if (value.indexOf("enc:") === 0) return all;
    return quote + "whatsapp" + quote + sep + q + "enc:" + encodeContact(value) + q;
  });
  write("data/prices.js", source.slice(0, at) + tail);
})();

/* ---------------- Run ---------------- */
write("index.html", read("index.html"));
var home = read("index.html");
var reserved = ["p", "api", "find", "assets", "data", "scripts", "tracker-demo", "prices", "verify", "terms", "privacy"];
var builtGroups = [];
LIVE.concat(PREVIEW).forEach(function (g) {
  var slug = slugify(g);
  var privatePath = !!g.preview && /^p\/[a-z0-9-]+$/.test(slug);
  if ((!/^[a-z0-9-]+$/.test(slug) && !privatePath) || reserved.indexOf(slug) !== -1) {
    console.error("Skipped " + g.name + ": invalid or reserved slug '" + slug + "'");
    return;
  }
  write(slug + "/index.html", groupPage(home, g, slug));
  builtGroups.push(slug + (g.preview ? " (preview, noindex)" : ""));
});

write("data/directory.js", directoryData());
write("find/index.html", findPage());
write("prices/index.html", pricesHome());
var builtCities = [];
(PRICES.cities || []).forEach(function (c) {
  write("prices/" + c.slug + "/index.html", cityPage(c));
  var st = cityState(c.slug);
  builtCities.push(c.slug + " (" + st.rows + " current prices, " + st.sellers + " sellers, " + (st.indexable ? "index" : "noindex") + ")");
});

var urls = [{ loc: SITE }, { loc: SITE + "find/" }, { loc: SITE + "verify/" }, { loc: SITE + "terms/" }, { loc: SITE + "privacy/" }];
LIVE.forEach(function (g) { urls.push({ loc: SITE + slugify(g) + "/", lastmod: g.updated }); });
if ((PRICES.cities || []).some(function (c) { return cityState(c.slug).indexable; })) urls.push({ loc: SITE + "prices/" });
(PRICES.cities || []).forEach(function (c) {
  var st = cityState(c.slug);
  if (st.indexable) urls.push({ loc: SITE + "prices/" + c.slug + "/", lastmod: st.latest });
});
write("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map(function (u) { return "  <url>\n    <loc>" + esc(u.loc) + "</loc>" + (u.lastmod && /^\d{4}-\d{2}-\d{2}$/.test(u.lastmod) ? "\n    <lastmod>" + u.lastmod + "</lastmod>" : "") + "\n  </url>"; }).join("\n") +
  "\n</urlset>\n");
/* Recover shared links with stray punctuation or different letter case. */
(function () {
  var known = LIVE.map(slugify).filter(function (slug) {
    return /^[a-z0-9-]+$/.test(slug) && reserved.indexOf(slug) === -1;
  });
  ["find", "prices", "verify", "terms", "privacy"].forEach(function (slug) { known.push(slug); });
  (PRICES.cities || []).forEach(function (c) { known.push("prices/" + c.slug); });
  known = known.filter(function (slug, i) {
    return /^[a-z0-9-]+(?:\/[a-z0-9-]+)?$/.test(slug) && known.indexOf(slug) === i && fs.existsSync(path.join(ROOT, slug, "index.html"));
  });
  var script = "(function(){\ntry{\nvar known=__KNOWN__;\nvar raw=location.pathname;\nif(raw.charAt(0)!==\"/\")return;\nvar p=raw;\nfor(var i=0;i<3;i++){var d=decodeURIComponent(p);if(d===p)break;p=d;}\nvar parts=p.slice(1).split(\"/\").map(function(part){\nreturn part.replace(/^[\"'\\u201c\\u201d\\u2018\\u2019([{<\\s]+/,\"\").replace(/[\"'\\u201c\\u201d\\u2018\\u2019.,;:!?)\\]}>\\s]+$/,\"\").toLowerCase();\n});\nwhile(parts.length&&parts[parts.length-1]===\"\")parts.pop();\nvar slug=parts.join(\"/\");\nif(known.indexOf(slug)===-1)return;\nvar clean=\"/\"+slug;\nvar original=decodeURIComponent(raw);\nif(original===clean||original===clean+\"/\")return;\nlocation.replace(clean+location.search+location.hash);\n}catch(e){}\n})();".replace("__KNOWN__", function () { return JSON.stringify(known); });
  var html = read("404.html").replace(/<!-- 404-redirect -->[\s\S]*?<!-- end-404-redirect -->\n?/g, "");
  var block = "<!-- 404-redirect --><script>" + script + "</script><!-- end-404-redirect -->\n";
  if (html.indexOf("<!-- end-security-meta -->\n") === -1) throw new Error("Missing security settings in 404.html.");
  write("404.html", html.replace("<!-- end-security-meta -->\n", function (m) { return m + block; }));
})();

write("robots.txt", "User-agent: *\nAllow: /\n\nSitemap: " + SITE + "sitemap.xml\n");

console.log("Group pages: " + builtGroups.join(", "));
console.log("Price pages: prices/, " + builtCities.join(", "));
// Apply shared security settings to every generated and static page.
(function finalPass(folder, prefix) {
  fs.readdirSync(folder, { withFileTypes: true }).forEach(function (entry) {
    if (entry.name.charAt(0) === "." || entry.name === "node_modules") return;
    var rel = prefix + entry.name;
    if (entry.isDirectory()) {
      if (["assets", "data", "scripts", "functions", "cloudflare", "dist"].indexOf(entry.name) === -1) finalPass(path.join(folder, entry.name), rel + "/");
    } else if (entry.name.endsWith(".html")) {
      write(rel, read(rel));
    }
  });
})(ROOT, "");
console.log("Sitemap: " + urls.length + " URLs");
