var FORM_ENDPOINT = "https://api.web3forms.com/submit";
var WEB3FORMS_KEY = "65df9c75-1080-4b23-8cbc-e96f34219c7c";
(function () {
  "use strict";

  /* Analytics: forward only the event and listing slug to the cookieless counter. */
  function track(name, params) {
    try {
      if (typeof window.PamoniCount !== "function" || !params) return;
      if (name === "whatsapp_click") window.PamoniCount("wa-tap", params.group_slug);
      else if (name === "group_share") window.PamoniCount("share", params.group_slug);
    } catch (err) {}
  }
  function trackViewMode() { return document.body.classList.contains("single-group-mode") ? "direct" : "directory"; }
  function trackGroup(g) { return { group_slug: g && !g.example ? groupSlug(g) : "", group_name: g && g.name ? String(g.name) : "" }; }
  function trackSelectedPlan(card, g) {
    var on = card ? card.querySelector('.plan[data-plan][aria-pressed="true"]') : null;
    if (!on && g && typeof g.defaultPlan === "number" && !(card && card.querySelector(".plan[data-plan]"))) return groupPlans(g)[g.defaultPlan] || null;
    return on && g ? (groupPlans(g)[Number(on.getAttribute("data-plan"))] || null) : null;
  }

  var LOGO = "assets/pamoni-pfp-1-together-p.svg";
  /* "" on the home page, "../" on /mimi/ and /prices/, "../../" on /prices/lagos/. Set on <body data-root>. */
  var ROOT = document.body.getAttribute("data-root") || "";
  /* The group whose own page this is (/mimi/ sets data-page-group="mimi"). Empty on the home page. */
  var PAGE_GROUP = (document.body.getAttribute("data-page-group") || "").trim().toLowerCase();
  function rootUrl(path) { return ROOT + String(path || "").replace(/^\.?\//, ""); }
  /* Pamoni contact details, in one place so other features can reuse them */
  var PAMONI_WHATSAPP = "enc:MjE3MDMyNjMwODQzMg==";
  var groups = Array.isArray(window.LIVE_GROUPS) ? window.LIVE_GROUPS : [];
  /* Preview pages: Organizers who have not approved yet. Reachable only by their own link, never listed. */
  var previewGroups = Array.isArray(window.PREVIEW_GROUPS) ? window.PREVIEW_GROUPS : [];
  var example = window.EXAMPLE_GROUP || null;
  var categories = window.PAMONI_CATEGORIES || ["Foodstuff savings", "Meat and cow sharing", "Bulk buying", "Market runners", "Food marts and wholesalers", "Christmas and Easter hampers"];
  /* Older category names map to the current ones */
  var CAT_ALIASES = window.PAMONI_CATEGORY_ALIASES || { "Food savings": "Foodstuff savings" };
  var CAT_CHIPS = window.PAMONI_CATEGORY_CHIPS || {};
  function catOf(g) { var c = String((g && g.category) || "").trim(); return CAT_ALIASES[c] || c; }
  /* Page wording per category, so pages for market runners, food marts and hamper Organizers do not read like a savings group.
     A group can override any of these with its own field: facts, plansTitle, priceUnit, plansLabel, viewLabel, photosTitle, planWord. */
  var CAT_WORDS = {
    "Foodstuff savings": { facts: [["Cycle", "cycle"], ["Schedule", "schedule"], ["Distribution", "distribution"], ["Entry fee", "entry"]], plansTitle: "Monthly packages", priceUnit: "monthly", plansLabel: "Packages", viewLabel: "View packages", photosTitle: "Past delivery proof", planWord: "package", join: "joining" },
    "Meat and protein shares": { facts: [["Next sharing", "cycle"], ["Payment", "schedule"], ["Delivery or pickup", "distribution"], ["Entry fee", "entry"]], plansTitle: "Sharing options", priceUnit: "", plansLabel: "Options", viewLabel: "View options", photosTitle: "Past sharing proof", planWord: "option", join: "joining" },
    "Bulk buying": { facts: [["Order window", "cycle"], ["Payment", "schedule"], ["Delivery or pickup", "distribution"], ["Entry fee", "entry"]], plansTitle: "Bulk options", priceUnit: "", plansLabel: "Options", viewLabel: "View options", photosTitle: "Past order proof", planWord: "option", join: "joining" },
    "Market runners": { facts: [["Order days", "cycle"], ["Delivery", "schedule"], ["Delivery areas", "distribution"], ["Service fee", "entry"]], plansTitle: "Services and prices", priceUnit: "", plansLabel: "Services", viewLabel: "View services", photosTitle: "Past market runs", planWord: "service", join: "using your service" },
    "Food marts and wholesalers": { facts: [["Open", "cycle"], ["Orders", "schedule"], ["Delivery areas", "distribution"], ["Minimum order", "entry"]], plansTitle: "Products and prices", priceUnit: "", plansLabel: "Products", viewLabel: "View products", photosTitle: "Recent orders and stock", photosTitlePlain: true, planWord: "product", join: "ordering from you" },
    "Festive hampers and packages": { facts: [["Order by", "cycle"], ["Delivery", "schedule"], ["Delivery or pickup", "distribution"], ["Deposit", "entry"]], plansTitle: "Hampers", priceUnit: "", plansLabel: "Hampers", viewLabel: "View hampers", photosTitle: "Past hampers", planWord: "hamper", join: "ordering a hamper" },
    "Fresh produce sellers": { facts: [["Market", "cycle"], ["Order days", "schedule"], ["Delivery areas", "distribution"], ["Minimum order", "entry"]], plansTitle: "Items and prices", priceUnit: "", plansLabel: "Items", viewLabel: "View items", photosTitle: "Recent produce", photosTitlePlain: true, planWord: "item", join: "ordering from you" },
    "Farm direct": { facts: [["Supply days", "cycle"], ["Orders", "schedule"], ["Delivery or pickup", "distribution"], ["Minimum order", "entry"]], plansTitle: "Products and prices", priceUnit: "", plansLabel: "Products", viewLabel: "View products", photosTitle: "Recent harvests and orders", photosTitlePlain: true, planWord: "product", join: "ordering from you" },
    "Soup and kitchen prep": { facts: [["Order days", "cycle"], ["Delivery", "schedule"], ["Delivery areas", "distribution"], ["Minimum order", "entry"]], plansTitle: "Packs and prices", priceUnit: "", plansLabel: "Packs", viewLabel: "View packs", photosTitle: "Recent packs", photosTitlePlain: true, planWord: "pack", join: "ordering from you" }
  };
  function wordsFor(g) {
    var base = CAT_WORDS[catOf(g)] || CAT_WORDS["Foodstuff savings"];
    var out = {};
    Object.keys(base).forEach(function (k) { out[k] = base[k]; });
    ["plansTitle", "priceUnit", "plansLabel", "viewLabel", "photosTitle", "planWord"].forEach(function (k) { if (g && g[k] != null) out[k] = String(g[k]); });
    return out;
  }
  function fullUnit(u) {
    var words = { "/mo": "monthly", "/month": "monthly", "mo": "monthly", "/wk": "weekly", "/week": "weekly", "wk": "weekly", "/day": "daily", "/d": "daily" };
    var key = String(u).trim().toLowerCase();
    return Object.prototype.hasOwnProperty.call(words, key) ? words[key] : u;
  }
  function unitHTML(g, p) {
    var u = fullUnit(p && p.unit != null ? String(p.unit) : wordsFor(g).priceUnit);
    if (!u) return "";
    return u.charAt(0) === "/" ? '<span>' + esc(u) + '</span>' : ' <span class="price-unit">' + esc(u) + '</span>';
  }
  function unitText(g, p) {
    var u = fullUnit(p && p.unit != null ? String(p.unit) : wordsFor(g).priceUnit);
    if (!u) return "";
    return u.charAt(0) === "/" ? u : " " + u;
  }
  /* Optional "weekly" on a plan: shown under the main price, e.g. "\u20A61,750 weekly or \u20A67,750 monthly".
     Without "weekly" the plan's "total" line is shown unchanged. */
  function planAltText(p) {
    var w = p && p.weekly != null ? String(p.weekly).trim() : "";
    var t = p && p.total != null ? String(p.total).trim() : "";
    if (!w) return esc(t);
    var rest = t.replace(/^or\s+/i, "");
    /* each part stays on one line; on narrow desktop cards the second part drops to its own line */
    return '<span class="alt-part">' + esc(w) + " weekly</span>" + (rest ? " " + '<span class="alt-part">or ' + esc(rest) + "</span>" : "");
  }
  function planPricePhrase(g, plan) {
    var main = plan.monthly + unitText(g, plan);
    var w = plan && plan.weekly != null ? String(plan.weekly).trim() : "";
    if (!w) return main;
    var rest = String(plan.total || "").trim().replace(/^or\s+/i, "");
    return main + ", " + w + " weekly" + (rest ? " or " + rest : "");
  }
  function planHint(g, anyItems) {
    var w = wordsFor(g).planWord || "plan";
    return anyItems ? "Tap any " + w + " to view items" : "Tap " + (/^[aeiou]/i.test(w) ? "an " : "a ") + w + " to select it";
  }
  function factsHTML(g) {
    var items = [];
    if (Array.isArray(g.facts) && g.facts.length) {
      g.facts.forEach(function (f) { if (f && f.label && f.value != null && String(f.value).trim()) items.push([String(f.label), String(f.value)]); });
    } else {
      var extra = { deliveryAreas: g.deliveryAreas };
      wordsFor(g).facts.forEach(function (pair) {
        var v = g[pair[1]];
        if (pair[1] === "distribution" && !v && extra.deliveryAreas) v = extra.deliveryAreas;
        if (v != null && String(v).trim()) items.push([pair[0], String(v)]);
      });
      if (g.deliveryAreas && !items.some(function (it) { return it[1] === String(g.deliveryAreas); })) items.push(["Delivery areas", String(g.deliveryAreas)]);
    }
    if (!items.length) return "";
    return listingCatalog().facts(items);
  }

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function waLink(num) {
    return "#pamoni-wa=" + encodeURIComponent(window.PamoniContact.stored(num));
  }

  var waIcon = '<svg class="icon-wa icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.876 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.693.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413"/></svg>';

  var cardSeq = 0;
  var cardData = {};

  function initials(name) {
    var skip = { foodstuff: 1, savings: 1, club: 1, group: 1, foods: 1, food: 1, and: 1, the: 1, of: 1 };
    var words = String(name || "").replace(/[^\w\s]/g, " ").split(/\s+/).filter(Boolean);
    var main = words.filter(function (w) { return !skip[w.toLowerCase()]; });
    if (!main.length) main = words;
    if (main.length === 1) return main[0].slice(0, 2).toUpperCase();
    return (main[0].charAt(0) + main[1].charAt(0)).toUpperCase();
  }

  /* Small square thumbnails (96 px) for avatars, so a 40 px circle does not load a full photo */
  var AVATAR_THUMBS = {
    "assets/mimi/mimi-haul-1.jpg": "assets/avatars/mimi-haul-1-96.webp",
    "assets/mimi/mimi-haul-2.jpg": "assets/avatars/mimi-haul-2-96.webp",
    "assets/mimi/mimi-haul-3.jpg": "assets/avatars/mimi-haul-3-96.webp",
    "assets/mimi/mimi-haul-4.jpg": "assets/avatars/mimi-haul-4-96.webp",
    "assets/groups/rewagold-sharing-1.jpg": "assets/avatars/rewagold-sharing-1-96.webp",
    "assets/groups/vee-flyer.jpg": "assets/avatars/vee-flyer-96.webp"
  };
  /* Smaller copies (330 px wide) for the photo strips; the full photo opens in the viewer */
  var STRIP_THUMBS = {
    "assets/mimi/mimi-haul-1.jpg": "assets/thumbs/mimi-haul-1-360.webp",
    "assets/mimi/mimi-haul-2.jpg": "assets/thumbs/mimi-haul-2-360.webp",
    "assets/mimi/mimi-haul-3.jpg": "assets/thumbs/mimi-haul-3-360.webp",
    "assets/mimi/mimi-haul-4.jpg": "assets/thumbs/mimi-haul-4-360.webp",
    "assets/groups/rewagold-sharing-1.jpg": "assets/thumbs/rewagold-sharing-1-360.webp",
    "assets/groups/vee-flyer.jpg": "assets/thumbs/vee-flyer-360.webp"
  };
  function stripSrc(src) {
    src = String(src || "");
    return rootUrl(STRIP_THUMBS[src] || src);
  }
  /* Directory cards show these photos at most 148 x 78 CSS px, so a 300 px wide copy (2x) is enough there.
     The srcset keeps the 330 px copy for very high density screens. Group page photo strips keep the 330 px copy. */
  var DIR_THUMBS = {
    "assets/mimi/mimi-haul-1.jpg": "assets/thumbs/mimi-haul-1-300.webp",
    "assets/mimi/mimi-haul-2.jpg": "assets/thumbs/mimi-haul-2-300.webp",
    "assets/mimi/mimi-haul-3.jpg": "assets/thumbs/mimi-haul-3-300.webp",
    "assets/mimi/mimi-haul-4.jpg": "assets/thumbs/mimi-haul-4-300.webp",
    "assets/groups/rewagold-sharing-1.jpg": "assets/thumbs/rewagold-sharing-1-300.webp",
    "assets/groups/vee-flyer.jpg": "assets/thumbs/vee-flyer-300.webp"
  };
  groups.concat(previewGroups).forEach(function (g) {
    if (!g || !g.thumbs) return;
    Object.assign(AVATAR_THUMBS, g.thumbs.avatar || {});
    Object.assign(STRIP_THUMBS, g.thumbs.strip || {});
    Object.assign(DIR_THUMBS, g.thumbs.dir || {});
  });
  function dirPhotoAttrs(src) {
    src = String(src || "");
    var small = DIR_THUMBS[src];
    if (!small) return ' src="' + esc(stripSrc(src)) + '"';
    var big = STRIP_THUMBS[src];
    var attrs = ' src="' + esc(rootUrl(small)) + '"';
    if (big) attrs += ' srcset="' + esc(rootUrl(small)) + ' 300w, ' + esc(rootUrl(big)) + ' 330w" sizes="148px"';
    return attrs;
  }
  function avatarSrc(src) {
    src = String(src || "");
    if (!src) return "";
    return rootUrl(AVATAR_THUMBS[src] || src);
  }
  function avatarHTML(g) {
    var imgSrc = g.avatarInitials ? "" : g.logo || (g.photos && g.photos.length && g.photos[0] && g.photos[0].src) || "";
    if (imgSrc) {
      var altText = g.logo ? (g.name + " logo") : (g.name + " delivery photo");
      return '<img class="avatar" src="' + esc(avatarSrc(imgSrc)) + '" alt="' + esc(altText) + '" width="48" height="48" loading="lazy" decoding="async">';
    }
    return '<span class="avatar avatar-mono" aria-hidden="true">' + esc(g.initials || initials(g.name)) + '</span>';
  }

  /* "Package 2 package" reads badly, so drop the plan word when the name already ends with it */
  function planLabel(g, plan) {
    var word = String(wordsFor(g).planWord || "");
    var name = String(plan.name || "");
    if (word && new RegExp("\\b" + word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i").test(name.trim())) return name;
    return (name + " " + word).trim();
  }

  function waMessage(g, plan) {
    if (g.whatsappText) {
      if (!plan) return g.whatsappText;
      if (g.isSeller && !plan.priceOnly && !plan.monthly && !plan.price) {
        return String(g.whatsappText).replace(/\s+$/, "") + " I am interested in: " + plan.name + ".";
      }
      if (plan.priceOnly) return String(g.whatsappText).replace(/\s+$/, "") + " I am interested in the " + planPricePhrase(g, plan) + " package.";
      return String(g.whatsappText).replace(/\s+$/, "") + " I am interested in the " + planLabel(g, plan) + " (" + planPricePhrase(g, plan) + ").";
    }
    var msg = "Hello, I saw " + g.name + " on Pamoni and I'm interested in " + wordsFor(g).join + ".";
    if (plan) msg = "Hello, I saw " + g.name + " on Pamoni and I'm interested in the " + planLabel(g, plan) + " (" + planPricePhrase(g, plan) + ").";
    return msg;
  }

  /* What members say (reviews). Added by hand to the reviews array in data/groups.js after Pamoni checks them. */
  function groupReviews(g) {
    return (g && Array.isArray(g.reviews) ? g.reviews : []).filter(function (r) { return r && String(r.text || "").trim(); });
  }
  function memberForReview(g) {
    var mid = "";
    try {
      var q = new URLSearchParams(location.search);
      var qg = String(q.get("group") || "").trim().toLowerCase() || PAGE_GROUP;
      if (qg !== groupSlug(g)) return null;
      mid = String(q.get("m") || "").trim().toLowerCase();
    } catch (err) { return null; }
    if (!mid) return null;
    var t = window.PAMONI_TRACKERS && window.PAMONI_TRACKERS[groupSlug(g)];
    var list = t && Array.isArray(t.members) ? t.members : [];
    for (var i = 0; i < list.length; i++) {
      if (String(list[i].id || "").trim().toLowerCase() === mid) return list[i];
    }
    return null;
  }
  function firstNameOf(m) { return String((m && m.name) || "").trim().split(/\s+/)[0] || ""; }
  function starValue(r) { var n = Number(r && r.stars); return n >= 1 && n <= 5 ? n : 0; }
  var starPath = "M12 2.6l2.9 5.9 6.5.95-4.7 4.58 1.11 6.47L12 17.45l-5.81 3.05 1.11-6.47-4.7-4.58 6.5-.95z";
  function starsHTML(avg) {
    var full = Math.round(avg);
    var out = '<span class="rv-stars" aria-hidden="true">';
    for (var i = 1; i <= 5; i++) out += '<svg viewBox="0 0 24 24" class="rv-star' + (i <= full ? " is-on" : "") + '"><path d="' + starPath + '"/></svg>';
    return out + "</span>";
  }
  function reviewsHTML(g, id, isExample) {
    if (isExample) return "";
    var list = groupReviews(g);
    var member = memberForReview(g);
    if (!list.length && !member) return "";
    var slug = groupSlug(g);
    var titleId = "rv-title-" + id;
    var html = '<section class="reviews" aria-labelledby="' + titleId + '" data-review-slug="' + esc(slug) + '">';
    html += '<div class="rv-head"><h3 class="block-title rv-title" id="' + titleId + '">What members say</h3>';
    var rated = list.filter(starValue);
    if (list.length >= 5 && rated.length >= 5) {
      var avg = rated.reduce(function (a, r) { return a + starValue(r); }, 0) / rated.length;
      html += '<p class="rv-avg">' + starsHTML(avg) + '<span class="rv-avg-num">' + avg.toFixed(1) + '</span><span class="rv-avg-count">from ' + rated.length + ' member reviews</span></p>';
    }
    html += "</div>";
    if (list.length) {
      html += '<ul class="rv-list">' + list.map(function (r) {
        var meta = [r.name, r.package, r.month].filter(function (v) { return v != null && String(v).trim(); }).map(esc).join(", ");
        var reply = r.reply && String(r.reply).trim()
          ? '<div class="rv-reply"><p class="rv-reply-label">Reply from the Organizer</p><p class="rv-reply-text">' + esc(r.reply) + "</p></div>"
          : "";
        return '<li class="rv-item"><blockquote class="rv-quote"><p>' + esc(String(r.text).trim()) + "</p></blockquote>" +
          (meta ? '<p class="rv-meta">' + meta + "</p>" : "") + reply + "</li>";
      }).join("") + "</ul>";
    }
    if (member) {
      var fid = "rv-form-" + id;
      var plans = groupPlans(g).map(function (p) { return String(p.name || ""); });
      var pkg = String(member.package || "");
      html += '<div class="rv-leave">' +
        '<button class="btn btn-outline rv-open" type="button" data-rv-open aria-expanded="false" aria-controls="' + fid + '">Leave a review</button>' +
        '<form class="rv-form" id="' + fid + '" data-rv-form data-member-id="' + esc(member.id) + '" data-member-name="' + esc(firstNameOf(member)) + '" novalidate hidden>' +
          '<p class="rv-form-intro">' + (firstNameOf(member) ? esc(firstNameOf(member)) + ", tell" : "Tell") + " others how " + esc(g.name) + " has been for you.</p>" +
          '<div class="field"><label for="' + fid + '-text">Your review</label>' +
          '<textarea id="' + fid + '-text" name="review" rows="3" maxlength="300" placeholder="For example, my package came on time and everything was there" aria-describedby="' + fid + '-err"></textarea>' +
          '<p class="error" id="' + fid + '-err" role="alert" hidden></p></div>' +
          '<div class="field"><label for="' + fid + '-pkg">Your package</label>' +
          '<select id="' + fid + '-pkg" name="package">' + plans.map(function (n) { return '<option value="' + esc(n) + '"' + (n === pkg ? " selected" : "") + ">" + esc(n) + "</option>"; }).join("") + "</select></div>" +
          '<input class="hp-field" type="text" name="botcheck" tabindex="-1" autocomplete="off" aria-hidden="true">' +
          '<p class="sheet-error rv-send-error" role="alert" hidden>We could not send your review right now. Try again, or message Pamoni on <a class="rv-error-wa" href="' + waLink(PAMONI_WHATSAPP) + '" target="_blank" rel="noopener">WhatsApp</a>.</p>' +
          '<div class="rv-actions"><button class="btn btn-gold" type="submit">Send review</button><button class="btn btn-outline" type="button" data-rv-cancel>Cancel</button></div>' +
        "</form>" +
        '<div class="rv-done" data-rv-done role="status" tabindex="-1" hidden><p class="rv-done-title">Thank you, your review was sent</p><p>It will show here after we check it.</p></div>' +
      "</div>";
    }
    html += "</section>";
    return html;
  }

  function photosHTML(g, id) {
    var photos = Array.isArray(g.photos) ? g.photos.filter(function (p) { return p && p.src; }) : [];
    if (!photos.length) return "";
    return '<div class="photos' + (g.heroPhoto ? ' photos-hero' : '') + '"><div class="block-title">' + esc(wordsFor(g).photosTitle) + '</div><div class="photo-strip">' +
      photos.map(function (p, i) {
        return '<button class="photo-thumb' + (p.flyer && photos.some(function (x) { return !x.flyer; }) ? ' photo-thumb-flyer' : '') + '" type="button" data-card="' + id + '" data-photo="' + i + '" aria-label="View photo ' + (i + 1) + ' of ' + photos.length + (p.caption ? ": " + esc(p.caption) : "") + '">' +
          '<img src="' + esc(stripSrc(p.src)) + '" alt="' + esc(p.alt || p.caption || g.name + " past delivery") + '" width="160" height="100"' + (i === 0 && PAGE_GROUP ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async"></button>';
      }).join("") + '</div></div>';
  }

  function groupPlans(g) { return (g.plans || g.packages || g.services || []).filter(function (p) { return p && typeof p === "object"; }).map(function (p) { return p.monthly || !p.price ? p : Object.assign({}, p, { monthly: p.price }); }); }

  function groupSlug(g) {
    if (g && g.slug) return String(g.slug).trim().toLowerCase();
    var base = String((g && g.name) || "").toLowerCase();
    if (base.normalize) base = base.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
    return base.replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  }

  function siteBasePath() {
    var p = location.pathname || "/";
    p = p.replace(/index\.html?$/i, "");
    if (p.charAt(p.length - 1) !== "/") p = p.slice(0, p.lastIndexOf("/") + 1);
    var up = (ROOT.match(/\.\.\//g) || []).length;
    for (var i = 0; i < up; i++) p = p.replace(/[^\/]*\/$/, "");
    return p;
  }

  /* Clean per-group link, e.g. https://usepamoni.com/mimi/ (built by scripts/build-group-pages.js) */
  function groupPath(g) { return groupSlug(g).split("/").map(encodeURIComponent).join("/"); }
  function groupUrl(g) {
    var slug = groupPath(g);
    /* ?from=share marks links shared from Pamoni */
    if (location.protocol !== "file:" && location.origin && location.origin !== "null") return location.origin + siteBasePath() + slug + "/?from=share";
    return "https://usepamoni.com/" + slug + "/?from=share";
  }

  /* How it works: the rows people decide on (collection, fees, refunds) always show.
     The rest sit behind a "See all rules" toggle. All text is kept. */
  var HOW_KEY_LABELS = ["collection", "clearance fee", "collection fee", "fees", "refunds", "refund"];

  /* BEGIN shared listing catalog */
  function listingCatalog() {
    function e(v) {
      return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
      });
    }
    var paths = {
      truck: '<path d="M10 17h4V5H2v12h3"/><path d="M14 9h4l4 4v4h-3"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
      globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18"/><path d="M12 3a14 14 0 0 0 0 18"/>',
      bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
      chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 21 12Z"/>',
      calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>',
      wallet: '<path d="M3 7h15a3 3 0 0 1 3 3v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/><path d="M3 7V6a2 2 0 0 1 2-2h12"/><circle cx="17" cy="14" r="1"/>',
      seafood: '<path d="M3 12c4-6 11-7 16-3 1.2 1 2 2.2 2 3s-.8 2-2 3c-5 4-12 3-16-3Z"/><path d="M3 12 1 9v6l2-3Z"/><circle cx="16" cy="11" r=".6" fill="currentColor"/>',
      fish: '<path d="M4 12c3.5-5 9-6.5 14-3.5L21 6v12l-3-2.5C13 18.5 7.5 17 4 12Z"/><circle cx="15.5" cy="11" r=".6" fill="currentColor"/>',
      crayfish: '<path d="M8 14c0-4 2-7 4-7s4 3 4 7"/><path d="M7 14h10l-1 5H8l-1-5Z"/><path d="M9 7 6 4M15 7l3-3M8 11 4 10M16 11l4-1"/>',
      snail: '<circle cx="13" cy="13" r="5"/><path d="M13 13a2 2 0 1 1-2-2"/><path d="M8 16H4l1-3"/><path d="M6 10V7M8 9V6"/>',
      soup: '<path d="M4 11h16a8 8 0 0 1-16 0Z"/><path d="M8 7c0-1.5 1-2 1-3.5M12 7c0-1.5 1-2 1-3.5M16 7c0-1.5 1-2 1-3.5"/>',
      staple: '<path d="M5 19c2-7 5-12 7-15 2 3 5 8 7 15"/><path d="M8 14h8M7 17h10"/>',
      meat: '<path d="M15 4c3 1 5 4 4 7-1 4-6 8-10 7-3-.7-4-4-2-7 2-3 5-7 8-7Z"/><path d="M9 14c1 1 3 1 4 0"/>',
      box: '<path d="m21 8-9-5-9 5 9 5 9-5Z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>'
    };
    function icon(name, cls) {
      return '<svg class="' + cls + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' + (paths[name] || paths.box) + '</svg>';
    }
    function factPhrase(label, value) {
      var l = String(label || "").trim();
      var v = String(value || "").trim();
      var ll = l.toLowerCase();
      if (ll === "delivery" && /^nationwide$/i.test(v)) return "Delivers nationwide";
      if (ll === "export" && /^available$/i.test(v)) return "Exports";
      if (ll === "orders" && /whatsapp/i.test(v)) return "Orders on WhatsApp";
      if (ll === "sales") return v;
      if (ll === "payment") return /payment|weekly|daily|monthly|₦/i.test(v) ? v : v.charAt(0).toUpperCase() + v.slice(1) + " payments";
      if (ll === "starts") return "Starts " + v;
      if (ll === "last payment") return "Last payment " + v;
      if (ll === "food delivery") return "Food delivery " + v;
      if (ll === "payment method") return v;
      if (/registration/.test(ll)) return v + " registration";
      if (ll === "entry fee") return /free/i.test(v) ? "Free registration" : v + " entry";
      if (ll === "duration" || ll === "cycle" || ll === "season" || ll === "scheme" || ll === "plan") return v;
      if (ll === "distribution") return /^deliver/i.test(v) ? v : "Delivery in " + v;
      if (ll === "schedule" || ll === "monthly deadline") return ll === "monthly deadline" ? "Pay " + v : v;
      if (ll === "nov and dec") return "Nov and Dec, pay by " + v.replace(/^Pay by\s*/i, "");
      return v;
    }
    function factIcon(label, phrase) {
      var t = (label + " " + phrase).toLowerCase();
      if (/export/.test(t)) return "globe";
      if (/deliver/.test(t)) return "truck";
      if (/whatsapp|order/.test(t)) return "chat";
      if (/wholesale|retail|sales/.test(t)) return "bag";
      if (/pay|fee|registration|transfer|₦/.test(t)) return "wallet";
      if (/start|duration|cycle|season|month|jan|dec|2027|2026/.test(t)) return "calendar";
      return "box";
    }
    function facts(items) {
      if (!items.length) return "";
      return '<div class="fact-tiles" data-facts="' + items.length + '">' + items.map(function (it) {
        var phrase = factPhrase(it[0], it[1]);
        return '<div class="fact-tile">' + icon(factIcon(it[0], phrase), "fact-tile-icon") + '<span>' + e(phrase) + '</span></div>';
      }).join("") + '</div>';
    }
    function joinItems(list) {
      var a = list.map(function (s) { return String(s).trim(); }).filter(Boolean);
      if (a.length <= 1) return a[0] || "";
      if (a.length === 2) return a[0] + " and " + a[1];
      return a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
    }
    function groupsOf(g) {
      return (Array.isArray(g.productGroups) ? g.productGroups : []).filter(function (c) {
        return c && c.name && Array.isArray(c.items) && c.items.length;
      });
    }
    function catalog(g, title) {
      var groups = groupsOf(g);
      if (!groups.length) return "";
      var rows = groups.map(function (c) {
        var preview = c.items.slice(0, 4);
        return '<li class="sell-cat">' + icon(c.icon || "box", "sell-cat-icon") +
          '<span class="sell-cat-body"><span class="sell-cat-name">' + e(c.name) + '</span>' +
          '<span class="sell-cat-line">' + e(joinItems(preview)) + '</span></span></li>';
      }).join("");
      var full = groups.map(function (c) {
        return '<div class="sell-full-group"><p class="sell-full-name">' + e(c.name) + '</p><p class="sell-full-line">' + e(joinItems(c.items)) + '</p></div>';
      }).join("");
      var label = g.sellAllLabel || "See the full list";
      return '<section class="sell-catalog"><h2 class="block-title">' + e(title || "What we sell") + '</h2>' +
        '<ul class="sell-cats">' + rows + '</ul>' +
        '<details class="sell-all"><summary>' + e(label) + '</summary><div class="sell-all-body">' + full + '</div></details></section>';
    }
    return { facts: facts, catalog: catalog, groupsOf: groupsOf };
  }
  /* END shared listing catalog */

  /* BEGIN shared listing extras */
  function listingExtras(g) {
    function e(v) {
      return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
      });
    }
    var rules = [], offers = [];
    var instagram = g.instagram || "", facebook = g.facebook || "";
    (Array.isArray(g.howItWorks) ? g.howItWorks : []).forEach(function (x) {
      if (!x || !x.text) return;
      var label = String(x.label || "").trim().toLowerCase();
      var legacy = /^(services and social media|other services|also offers)$/i.test(String(g.howItWorksTitle || "").trim());
      if (label === "instagram") { if (!instagram) instagram = x.text; }
      else if (label === "facebook") { if (!facebook) facebook = x.url || x.text; }
      else if (legacy) offers.push(label && /^available$/i.test(String(x.text).trim()) ? x.label : (label ? x.label + ": " + x.text : x.text));
      else rules.push(x);
    });
    (Array.isArray(g.alsoOffers) ? g.alsoOffers : []).forEach(function (x) { if (x) offers.push(x); });

    var icons = {
      food: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
      meat: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
      market: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
      delivery: '<path d="M10 17h4V5H2v12h3"/><path d="M14 9h4l4 4v4h-3"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
      other: '<path d="m21 8-9-5-9 5 9 5 9-5Z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>',
      instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".7" fill="currentColor" stroke="none"/>',
      facebook: '<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>',
      external: '<path d="M7 17 17 7"/><path d="M7 7h10v10"/>'
    };
    function icon(name, cls) {
      return '<svg class="' + (cls || "") + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' + icons[name] + '</svg>';
    }
    function safeURL(value) {
      try {
        var u = new URL(String(value || "").trim());
        if (u.protocol !== "https:" || u.username || u.password || u.port) return null;
        return u;
      } catch (err) { return null; }
    }
    var social = [];
    var ig = String(instagram || "").trim();
    if (/^https?:/i.test(ig)) {
      var iu = safeURL(ig);
      ig = "";
      if (iu && ["instagram.com", "www.instagram.com"].indexOf(iu.hostname.toLowerCase()) !== -1) {
        var im = /^\/([A-Za-z0-9._]+)\/?$/.exec(iu.pathname);
        if (im && !/^(explore|accounts|direct|p|reels|search)$/i.test(im[1])) ig = im[1];
      }
    }
    ig = ig.replace(/^@/, "").toLowerCase();
    if (/^[a-z0-9._]{1,30}$/.test(ig) && !/^\.+$/.test(ig)) {
      social.push({ key: "instagram", name: "Instagram", handle: "@" + ig, url: "https://www.instagram.com/" + ig });
    }
    var fb = safeURL(facebook);
    if (fb && ["facebook.com", "www.facebook.com", "m.facebook.com", "web.facebook.com", "mbasic.facebook.com", "fb.com", "www.fb.com"].indexOf(fb.hostname.toLowerCase()) !== -1) {
      var parts = fb.pathname.split("/").filter(Boolean);
      var first = (parts[0] || "").toLowerCase();
      var valid = parts.length > 0 && !/^(search|login|login\.php|sharer|sharer\.php|share\.php|dialog|home\.php|watch|hashtag|help|recover)$/.test(first);
      if (first === "profile.php" && !/^\d+$/.test(fb.searchParams.get("id") || "")) valid = false;
      if (first === "pages" && parts.length < 2) valid = false;
      if (valid) {
        var fh = first;
        if (first === "profile.php") fh = "";
        else if (first === "pages") fh = parts[1] || "";
        else if (first === "p") fh = (parts[1] || "").replace(/-\d+$/, "");
        else if (first === "people") fh = parts[1] || "";
        try { fh = decodeURIComponent(fh); } catch (err) {}
        var fbName = String(g.facebookName || "").trim();
        social.push({ key: "facebook", name: "Facebook", handle: fbName || (fh ? (first === "pages" || first === "p" || first === "people" ? fh.replace(/-/g, " ") : "@" + fh) : "Facebook page"), url: fb.href });
      }
    }
    if (g.preferFacebook) social.sort(function (a, b) { return (b.key === "facebook") - (a.key === "facebook"); });

    var html = "";
    var items = offers.map(function (o) {
      var text = String(typeof o === "string" ? o : (o.text || o.name || "")).trim();
      if (!text) return "";
      var kind = typeof o === "object" && o.icon && Object.prototype.hasOwnProperty.call(icons, o.icon) ? o.icon : "";
      if (!kind) kind = /meat|goat|cow|beef/i.test(text) ? "meat" : /errand|market|shop/i.test(text) ? "market" : /deliver|shipping/i.test(text) ? "delivery" : /food|cook|meal/i.test(text) ? "food" : "other";
      return "<li>" + icon(kind, "listing-offer-icon") + "<span>" + e(text) + "</span></li>";
    }).join("");
    if (items) html += '<section class="listing-offers"><h2 class="block-title">Also offers</h2><ul class="listing-offers-list">' + items + '</ul></section>';
    if (social.length) {
      html += '<section class="listing-social"><h2 class="block-title">Social media</h2><ul class="listing-social-list">' + social.map(function (s) {
        return '<li><a class="listing-social-link" href="' + e(s.url) + '" target="_blank" rel="noopener noreferrer" aria-label="' + e(s.name + ": " + s.handle + " (opens in a new tab)") + '">' +
          '<span class="listing-social-logo">' + icon(s.key) + '</span><span class="listing-social-handle">' + e(s.handle) + '</span><span class="listing-social-platform">' + e(s.name) + '</span>' +
          icon("external", "listing-social-arrow") + '</a></li>';
      }).join("") + '</ul></section>';
    }
    return { html: html, rules: rules };
  }
  /* END shared listing extras */

  function howItWorksHTML(g, id) {
    var extras = listingExtras(g);
    var rulesHTML = rulesHTMLFor(g, id, extras.rules);
    return rulesHTML + extras.html;
  }
  function rulesHTMLFor(g, id, list) {
    if (!list.length) return "";
    var keyOf = function (x) { return String(x.label || "").trim().toLowerCase(); };
    var key = [], rest = [];
    list.forEach(function (x) { (HOW_KEY_LABELS.indexOf(keyOf(x)) !== -1 ? key : rest).push(x); });
    if (key.length < 2) { key = list; rest = []; }
    var row = function (x, extra) { return '<div class="how-row' + (extra ? ' how-row-more' : '') + '"' + (extra ? ' hidden' : '') + '>' + (x.label ? '<dt>' + esc(x.label) + '</dt>' : '') + '<dd>' + (x.tel ? '<a class="how-call" href="#" role="link" data-contact-kind="tel" data-contact="' + esc(window.PamoniContact.stored(x.tel)) + '">' + esc(x.text) + '</a>' : esc(x.text)) + '</dd></div>'; };
    var moreId = "how-more-" + id;
    var html = '<div class="how-works">' + (g.hideHowItWorksTitle ? '' : '<div class="block-title">' + esc(g.howItWorksTitle || "How it works") + '</div>') + '<dl class="how-list" id="' + moreId + '">' +
      key.map(function (x) { return row(x, false); }).join("") +
      rest.map(function (x) { return row(x, true); }).join("");
    var toggle = rest.length ? '<div class="how-toggle-row how-toggle-wrap"><button type="button" class="how-toggle" data-how-toggle aria-expanded="false" aria-controls="' + moreId + '">' +
        '<span class="how-toggle-text">See all rules</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button></div>' : '';
    return html + '</dl>' + toggle + '</div>';
  }

  function planItemFor(card, idx) {
    var btn = card.querySelector('.plan[data-plan="' + idx + '"]');
    return btn ? btn.closest(".plan-item") : null;
  }
  function panelFor(item) {
    if (!item) return null;
    var btn = item.querySelector(".plan");
    var pid = btn ? btn.getAttribute("aria-controls") : null;
    return pid ? document.getElementById(pid) : null;
  }

  /* Items open directly under the tapped package (on phone), or under its row (on wider screens). Only one package is open at a time. */
  function renderContents(card, g, idx) {
    card.querySelectorAll(".plan-item").forEach(function (item) {
      item.classList.remove("is-open");
      var panel = panelFor(item);
      if (panel) { panel.hidden = true; panel.innerHTML = ""; if (panel.parentNode !== item) item.appendChild(panel); }
    });
    var plan = idx == null ? null : groupPlans(g)[idx];
    if (!plan || !Array.isArray(plan.items) || !plan.items.length) return;
    var item = planItemFor(card, idx);
    var panel = panelFor(item);
    if (!panel) return;
    var check = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
    panel.innerHTML = '<div class="contents-panel">' +
      '<p class="contents-title">' + esc((plan.displayName || plan.priceOnly) ? "What's in this package" : "What's in " + plan.name) + (g.example ? ' <span class="contents-flag">Example items</span>' : '') + '</p>' +
      '<ul class="contents-list' + (g.compactPackageItems ? ' contents-list-compact' : '') + '" id="' + esc(panel.id) + '-list">' + plan.items.map(function (it, n) { return '<li' + (g.compactPackageItems && n >= 4 ? ' hidden' : '') + '>' + check + '<span>' + esc(it) + '</span></li>'; }).join("") + '</ul>' +
      '<div class="contents-foot' + (g.compactPackageItems ? ' contents-foot-compact' : '') + '">' +
      (g.compactPackageItems && plan.items.length > 4 ? '<button class="contents-hide" type="button" data-all-items="' + plan.items.length + '" aria-expanded="false" aria-controls="' + esc(panel.id) + '-list">See all ' + plan.items.length + ' items</button>' : '') +
      '<button class="contents-hide" type="button" data-hide-items>Hide items<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg></button></div>' +
      '</div>';
    panel.hidden = false;
    item.classList.add("is-open");
    placeOpenPanel(card);
    syncPlanViewLabels(card);
  }

  function planColumns(plansEl) {
    var cols = 1;
    try { cols = (getComputedStyle(plansEl).gridTemplateColumns || "").split(" ").filter(Boolean).length || 1; } catch (err) {}
    return cols;
  }

  /* Wider screens show packages in columns, so the open items sit under the whole row of the tapped package. */
  function placeOpenPanel(card) {
    var plansEl = card.querySelector(".plans");
    var item = card.querySelector(".plan-item.is-open");
    if (!plansEl || !item) return;
    var panel = panelFor(item);
    if (!panel) return;
    var items = Array.prototype.slice.call(plansEl.querySelectorAll(".plan-item"));
    var pos = items.indexOf(item);
    var cols = planColumns(plansEl);
    if (cols < 2) {
      if (panel.parentNode !== item) item.appendChild(panel);
      panel.classList.remove("is-row");
      return;
    }
    var rowEnd = Math.min(items.length - 1, pos - (pos % cols) + cols - 1);
    var anchor = items[rowEnd];
    if (anchor.nextSibling !== panel) plansEl.insertBefore(panel, anchor.nextSibling);
    panel.classList.add("is-row");
  }

  function revealPanel(card, idx) {
    var item = planItemFor(card, idx);
    var panel = panelFor(item);
    if (!panel || panel.hidden) return;
    var header = document.querySelector(".site-header");
    var top = (header ? header.getBoundingClientRect().height : 0) + 12;
    var bottom = window.innerHeight - 12;
    var pr = panel.getBoundingClientRect();
    var br = item.getBoundingClientRect();
    var delta = 0;
    if (pr.bottom > bottom) delta = pr.bottom - bottom;
    if (br.top - delta < top) delta = Math.max(0, br.top - top);
    if (delta < 2) return;
    var reduce = false;
    try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (err) {}
    try { window.scrollBy({ top: delta, left: 0, behavior: reduce ? "auto" : "smooth" }); } catch (err) { window.scrollBy(0, delta); }
  }

  function syncPlanViewLabels(card) {
    card.querySelectorAll(".plan[data-plan]").forEach(function (b) {
      var v = b.querySelector(".plan-view");
      if (!v) return;
      var open = b.getAttribute("aria-expanded") === "true";
      v.firstChild.nodeValue = open ? "Hide items" : "View items";
    });
  }

  function collapseContents(card) {
    var g = cardData[card.getAttribute("data-card-id")];
    card.querySelectorAll(".plan[data-plan]").forEach(function (b) {
      b.setAttribute("aria-pressed", "false");
      if (b.hasAttribute("aria-expanded")) b.setAttribute("aria-expanded", "false");
    });
    if (g) renderContents(card, g, null);
    syncPlanViewLabels(card);
    var hint = card.querySelector(".plans-hint");
    if (hint && g) hint.textContent = planHint(g, groupPlans(g).some(function (p) { return Array.isArray(p.items) && p.items.length; }));
    var wa = card.querySelector("[data-wa]");
    if (g && wa && g.whatsapp) wa.href = waLink(g.whatsapp) + "&text=" + encodeURIComponent(waMessage(g, null));
    var plansEl = card.querySelector(".plans");
    if (plansEl) {
      var r = plansEl.getBoundingClientRect();
      if (r.top < 0) plansEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  document.addEventListener("click", function (e) {
    var hide = e.target.closest ? e.target.closest("[data-hide-items]") : null;
    if (!hide) return;
    var card = hide.closest(".listing");
    if (!card) return;
    var openBtn = card.querySelector('.plan[data-plan][aria-expanded="true"]');
    collapseContents(card);
    if (openBtn) openBtn.focus({ preventScroll: true });
  });

  var shield = '<svg class="verified-seal" viewBox="0 0 24 24" aria-hidden="true"><path class="seal-shape" d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/><path class="seal-check" d="m9 12 2 2 4-4"/></svg>';

  function statusInfo(g) {
    var label = g.status || (g.open === false ? "Closed" : "Open");
    var k = String(label).toLowerCase();
    var cls = "st-open";
    if (g.open === false || k.indexOf("closed") !== -1 || k.indexOf("full") !== -1) cls = "st-closed";
    else if (k.indexOf("filling") !== -1 || k.indexOf("few") !== -1) cls = "st-filling";
    else if (k.indexOf("waitlist") !== -1 || k.indexOf("soon") !== -1) cls = "st-waitlist";
    return { label: label, cls: cls };
  }

  function cardHTML(g, opts) {
    opts = opts || {};
    var isExample = !!g.example;
    var isPreview = !!g.preview;
    var id = "card" + (++cardSeq);
    cardData[id] = g;
    /* On its own page the group name is the page heading */
    var nameTag = PAGE_GROUP && groupSlug(g) === PAGE_GROUP ? "h1" : "h3";
    var planList = groupPlans(g);
    var anyItems = planList.some(function (p) { return Array.isArray(p.items) && p.items.length; });
    var plans = planList.map(function (p, i) {
      var hasItems = Array.isArray(p.items) && p.items.length;
      var pid = "contents-" + id + "-" + i;
      return '<div class="plan-item"><button class="plan' + (p.priceOnly ? ' plan-price-only' : '') + (p.weekly ? ' has-weekly' : '') + '" type="button" aria-pressed="false" ' + (hasItems ? 'aria-expanded="false" aria-controls="' + pid + '" ' : '') + 'data-plan="' + i + '"><span class="plan-check" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg></span><div class="plan-name">' + esc(p.displayName || p.name) + '</div>' +
        '<div class="plan-price">' + esc(p.monthly) + unitHTML(g, p) + '</div>' +
        (planAltText(p) ? '<div class="plan-total">' + planAltText(p) + (p.note ? '<span class="plan-note">' + esc(p.note) + '</span>' : '') + '</div>' : '') +
        (hasItems ? '<span class="plan-view">View items<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></span>' : '') +
        '</button>' +
        (hasItems ? '<div class="plan-items" id="' + pid + '" role="region" aria-label="What is in ' + esc(p.name) + '" hidden></div>' : '') +
        '</div>';
    }).join("");

    var shareBtn = '<button class="share-btn" type="button" data-share="' + id + '" aria-live="polite"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v13"/><path d="m16 6-4-4-4 4"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/></svg><span>Share</span></button>';
    var cta;
    if (isExample) {
      cta = '<button class="cta-btn is-demo" type="button" data-scroll="#list-group">List your group</button>';
    } else if (g.whatsapp) {
      cta = '<a class="cta-btn" data-wa="' + id + '" href="' + esc(waLink(g.whatsapp) + "&text=" + encodeURIComponent(waMessage(g, null))) + '" target="_blank" rel="noopener">' + waIcon +
        'Message on WhatsApp</a>';
    } else {
      cta = "";
    }

    var st = statusInfo(g);
    var loc = g.location || g.city || "";
    var coverageText = g.deliveryCoverage || (isCoverageType(g.coverage) ? multiStateText(g) : g.coverage);
    if (coverageText && coverageText !== g.city && loc.indexOf(coverageText) === -1) {
      loc += ". Delivers to " + coverageText;
    }

    return '<article data-card-id="' + id + '" class="listing listing-detail' + (isExample ? " is-example" : "") + '">' +
      (isExample ? '<p class="listing-sample">Sample listing</p>' : '') +
      (isPreview ? '<p class="listing-preview">Preview for the Organizer. This page is not listed on Pamoni yet.</p>' : '') +
      '<div class="listing-body">' +
        '<div class="listing-top"><span class="listing-tags"><span class="tag">' + esc(g.tag || "Founding Group") + '</span>' +
        (catOf(g) ? '<span class="cat-pill">' + esc(catOf(g)) + '</span>' : '') +
        (isPreview || g.verified === false ? '' : '<button type="button" class="verified-link verified-badge verify-open" data-verify-open aria-haspopup="dialog">' + shield + '<span>Verified by Pamoni</span></button>') + '</span>' +
        (isPreview && !g.status ? '' : '<span class="status ' + st.cls + '">' + esc(st.label) + '</span>') + '</div>' +
        '<div class="listing-id">' + avatarHTML(g) + '<div class="listing-id-text">' +
        '<' + nameTag + ' class="listing-name">' + esc(g.name) + '</' + nameTag + '>' +
        '<p class="listing-loc">' + esc(loc) + '</p>' +
        '</div></div>' +
        photosHTML(g, id) +
        factsHTML(g) +
        (listingCatalog().groupsOf(g).length ? listingCatalog().catalog(g, wordsFor(g).plansTitle) :
          ((planList.length ? '<div class="block-title plans-title">' + esc(wordsFor(g).plansTitle) + ' <span class="plans-hint">' + planHint(g, anyItems) + '</span></div>' : '') +
          (planList.length ? '<div class="plans" role="group" aria-label="' + esc(wordsFor(g).plansLabel) + '">' + plans + '</div>' : ''))) +
        (g.packagesNote && !/whatsapp/i.test(String(g.packagesNote)) ? '<p class="packages-note">' + esc(g.packagesNote) + '</p>' : '') +
        howItWorksHTML(g, id) +
        (g.terms && String(g.terms).trim() ? '<div class="details"><p class="detail-copy"><span class="detail-title">Terms</span> ' + esc(g.terms) + '</p></div>' : '') +
        reviewsHTML(g, id, isExample) +
        (PAGE_GROUP && groupSlug(g) === PAGE_GROUP && !isExample ? beforePayHTML(g, isPreview) : '') +
        (g.packagesNote && /whatsapp/i.test(String(g.packagesNote)) ? '<p class="packages-note packages-note-near-cta">' + esc(g.packagesNote) + '</p>' : '') +
        '<div class="action-row">' + cta + shareBtn + '</div>' +
        (PAGE_GROUP && groupSlug(g) === PAGE_GROUP && !isPreview && !isExample ? '' : '<p class="listing-foot">' + (g.isSeller ? 'Payments go directly to the seller.' : 'Payments go directly to the group.') + '</p>') +
        claimHTML(g, isExample) +
      '</div></article>';
  }

  function beforePayHTML(g, isPreview) {
    var date = String(g.verifiedDate || "").trim();
    var who = /organi[sz]er/i.test(String(g.category || "") + " " + String(g.tag || "")) ? "the Organizer" : "the seller or Organizer";
    return '<section class="before-pay" aria-labelledby="before-pay-title">' +
      '<h2 class="before-pay-title" id="before-pay-title">Before you pay</h2>' +
      '<ul class="before-pay-list">' +
      '<li>Match the bank account name to ' + who + '.</li>' +
      '<li>Start with a smaller package on your first order.</li>' +
      '<li>Keep receipts and WhatsApp messages until delivery.</li>' +
      '</ul>' +
      (isPreview || !date ? '' : '<p class="before-pay-verified">' + shield + '<span>Verified by Pamoni, ' + esc(date) + '</span></p>') +
      '</section>';
  }

  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("[data-report]") : null;
    if (a) track("report_problem_click", { group_slug: a.getAttribute("data-report") });
  });

  function claimHTML(g, isExample) {
    if (isExample) return "";
    var slug = groupSlug(g);
    if (!slug) return "";
    var href = "?claim=" + encodeURIComponent(slug);
    try {
      var q = new URLSearchParams(location.search);
      q.set("claim", slug);
      href = location.pathname + "?" + q.toString();
    } catch (err) {}
    var report = PAGE_GROUP && slug === PAGE_GROUP && !isExample
      ? '<a class="report-link" href="' + ROOT + 'verify/?group=' + encodeURIComponent(slug) + '#report" data-report="' + esc(slug) + '">Report a problem with this listing</a>'
      : '';
    return '<p class="claim-row"><a class="claim-link" href="' + esc(href) + '" data-claim="' + esc(slug) + '" aria-haspopup="dialog">Update or claim listing</a>' + report + '</p>';
  }

  /* Directory: location filter built only from live groups */
  var COVERAGE_TYPES = ["Single state", "Multiple states", "Nationwide"];
  var NATIONWIDE = "Nationwide";
  function isCoverageType(v) { return COVERAGE_TYPES.indexOf(String(v || "")) !== -1; }
  function isNationwide(g) { return !!g && g.coverage === NATIONWIDE; }
  function groupStates(g) {
    var list = Array.isArray(g.states) ? g.states.filter(Boolean).map(String) : [];
    if (g.state && list.indexOf(String(g.state)) === -1) list.unshift(String(g.state));
    return list;
  }
  function multiStateText(g) {
    if (g.coverage !== "Multiple states") return "";
    var st = groupStates(g);
    return st.length > 1 ? st.join(", ") : "";
  }
  function groupCountry(g) { return g.country ? String(g.country) : "Nigeria"; }
  function groupLocations(g) {
    if (groupCountry(g) !== "Nigeria") {
      var c = g.city || g.region || "";
      return c ? [String(c)] : [groupCountry(g)];
    }
    var st = groupStates(g);
    if (st.length) return st;
    return g.city ? [String(g.city)] : [];
  }
  function locationOptions() {
    var seen = {}, out = [], hasNationwide = false;
    groups.forEach(function (g) {
      if (isNationwide(g)) hasNationwide = true;
      groupLocations(g).forEach(function (l) { if (!seen[l]) { seen[l] = true; out.push(l); } });
    });
    out.sort(function (a, b) { return a.localeCompare(b); });
    if (hasNationwide) out.push(NATIONWIDE);
    return out;
  }
  function locationMatches(g, loc) {
    if (loc === "All") return true;
    if (loc === NATIONWIDE) return isNationwide(g);
    return groupLocations(g).indexOf(loc) !== -1;
  }
  /* A nationwide group based somewhere else still delivers to the chosen state.
     It is listed apart, under "Also delivers to <state>", so states do not look mixed. */
  function deliversFromElsewhere(g, loc) {
    if (loc === "All" || loc === NATIONWIDE) return false;
    return isNationwide(g) && groupLocations(g).indexOf(loc) === -1;
  }
  function stateFilterOn() { return state.city !== "All" && state.city !== NATIONWIDE; }

  /* Directory */
  var state = { city: "All", cat: "All", q: "" };
  var catEl = document.getElementById("cat-filters");
  var chipsEl = document.getElementById("city-filters");
  var pinnedEl = document.getElementById("city-pinned");
  var dirEl = document.getElementById("directory");
  var searchEl = document.getElementById("group-search");

  function renderChips() {
    if (!chipsEl) return;
    var opts = locationOptions();
    if (state.city !== "All" && opts.indexOf(state.city) === -1) state.city = "All";
    function chipHTML(c) {
      var label = c === "All" ? "All locations" : c;
      return '<button class="chip" type="button" data-city="' + esc(c) + '" aria-pressed="' + (state.city === c) + '">' + esc(label) + '</button>';
    }
    if (pinnedEl) {
      pinnedEl.innerHTML = chipHTML("All");
      chipsEl.innerHTML = opts.map(chipHTML).join("");
      var wrap = chipsEl.closest(".chips-wrap");
      if (wrap) wrap.classList.add("has-pinned");
    } else {
      chipsEl.innerHTML = ["All"].concat(opts).map(chipHTML).join("");
    }
  }

  /* Category filter built only from categories that have at least one live group */
  function liveCategories() {
    var present = {};
    groups.forEach(function (g) { if (catOf(g)) present[catOf(g)] = true; });
    var out = categories.filter(function (c) { return present[c]; });
    Object.keys(present).forEach(function (c) { if (out.indexOf(c) === -1) out.push(c); });
    return out;
  }

  function renderCatChips() {
    if (!catEl) return;
    var live = liveCategories();
    if (state.cat !== "All" && live.indexOf(state.cat) === -1) state.cat = "All";
    var all = ["All"].concat(live);
    catEl.innerHTML = all.map(function (c) {
      var label = c === "All" ? "All categories" : (CAT_CHIPS[c] || c);
      return '<button class="chip chip-cat" type="button" data-cat="' + esc(c) + '" aria-pressed="' + (state.cat === c) + '">' + esc(label) + '</button>';
    }).join("");
  }

  function matches(g) {
    var cityOk = locationMatches(g, state.city) || deliversFromElsewhere(g, state.city);
    var catOk = state.cat === "All" || catOf(g) === state.cat;
    var q = state.q.trim().toLowerCase();
    if (!q) return cityOk && catOk;
    var hay = [g.name, g.city, g.location, g.deliveryCoverage, g.state, groupStates(g).join(" "), g.country, g.coverage, catOf(g), g.deliveryAreas].join(" ").toLowerCase();
    return cityOk && catOk && hay.indexOf(q) !== -1;
  }

  function isFiltered() { return state.city !== "All" || state.cat !== "All" || !!state.q.trim(); }

  /* Show a filter only when it helps: 2+ locations, 2+ categories, 3+ groups for search */
  function updateFilterVisibility() {
    var showLoc = locationOptions().length >= 2;
    var showCat = liveCategories().length >= 2;
    var showSearch = groups.length >= 3;
    if (!showLoc) state.city = "All";
    if (!showCat) state.cat = "All";
    if (!showSearch) { state.q = ""; if (searchEl) searchEl.value = ""; }
    var locRow = chipsEl ? chipsEl.closest(".filter-row") : null;
    var catRow = catEl ? catEl.closest(".filter-row") : null;
    var searchWrap = searchEl ? searchEl.closest(".search") : null;
    if (locRow) locRow.hidden = !showLoc;
    if (catRow) catRow.hidden = !showCat;
    if (searchWrap) searchWrap.hidden = !showSearch;
    var box = document.querySelector("#groups .filters");
    if (box) {
      box.hidden = !(showLoc || showCat || showSearch);
      box.classList.toggle("has-search", showSearch);
    }
  }

  /* Compact directory card: scan and compare, opens the full group view */
  function priceValue(v) {
    var d = String(v == null ? "" : v).replace(/[^\d.]/g, "");
    var n = parseFloat(d);
    return isNaN(n) ? null : n;
  }
  function lowestPlan(g) {
    var best = null, bestN = Infinity;
    groupPlans(g).forEach(function (p) {
      var n = priceValue(p.monthly);
      if (n !== null && n < bestN) { bestN = n; best = p; }
    });
    return best || groupPlans(g)[0] || null;
  }
  function groupHref(g) { return ROOT + groupPath(g) + "/"; }

  function dirPhotosHTML(g, id) {
    var photos = Array.isArray(g.photos) ? g.photos.filter(function (p) { return p && p.src && !p.flyer; }) : [];
    if (!photos.length) return "";
    var shown = photos.slice(0, 3);
    var extra = photos.length - shown.length;
    return '<div class="dc-photos">' + shown.map(function (p, i) {
      var more = extra > 0 && i === shown.length - 1;
      return '<a class="dc-photo" href="' + esc(groupHref(g)) + '" tabindex="-1" aria-hidden="true">' +
        '<img' + dirPhotoAttrs(p.src) + ' alt="" width="120" height="80" loading="lazy" decoding="async">' +
        (more ? '<span class="dc-more">+' + extra + '</span>' : '') + '</a>';
    }).join("") + '</div>';
  }

  function dirCardHTML(g) {
    var id = "card" + (++cardSeq);
    cardData[id] = g;
    var slug = groupSlug(g);
    var st = statusInfo(g);
    var plans = groupPlans(g);
    var low = lowestPlan(g);
    var loc = g.location || g.city || "";
    var stats = [];
    var w = wordsFor(g);
    if (low && low.monthly) stats.push('<div class="dc-stat"><span class="dc-stat-label">From</span><span class="dc-stat-value dc-price">' + esc(low.monthly) + (unitText(g, low).charAt(0) === "/" ? '<span class="dc-unit">' + esc(unitText(g, low)) + '</span>' : (unitText(g, low) ? '<span class="dc-unit"> ' + esc(unitText(g, low).trim()) + '</span>' : '')) + '</span></div>');
    if (plans.length) stats.push('<div class="dc-stat"><span class="dc-stat-label">' + esc(w.plansLabel) + '</span><span class="dc-stat-value">' + plans.length + '</span></div>');
    if (g.cycle) stats.push('<div class="dc-stat"><span class="dc-stat-label">' + esc((Array.isArray(g.facts) && g.facts[0] && g.facts[0].label) || w.facts[0][0]) + '</span><span class="dc-stat-value">' + esc(g.cycle) + '</span></div>');
    var dates = Array.isArray(g.dates) ? g.dates.filter(function (d) { return d && d.label && d.value; }) : [];
    var datesHTML = dates.length ? '<dl class="dc-dates">' + dates.map(function (d) { return '<div><dt>' + esc(d.label) + '</dt><dd>' + esc(d.value) + '</dd></div>'; }).join("") + '</dl>' : '';
    var meta = [];
    if (!g.example && g.verified !== false) meta.push('<button type="button" class="dc-checked verify-open" data-verify-open aria-haspopup="dialog" aria-label="Verified by Pamoni. See what Verified means">' + shield + '<span>Verified by Pamoni</span></button>');
    if (!g.example && !g.preview && g.tag === "Founding Seller") meta.push('<span class="tag dc-founding">Founding Seller</span>');
    var done = Number(g.deliveriesDone);
    if (!g.example && done >= 1) meta.push('<span class="dc-deliveries">' + done + (done === 1 ? " delivery done" : " deliveries done") + "</span>");
    if (catOf(g)) meta.push('<span class="dc-cat">' + esc(catOf(g)) + '</span>');
    var sells = String(g.sellsTo || "").trim().toLowerCase();
    if (sells === "individuals") meta.push('<span class="dc-sells">Sells to individuals</span>');
    else if (sells === "groups") meta.push('<span class="dc-sells">Sells to groups</span>');
    else if (sells === "both") meta.push('<span class="dc-sells">Sells to individuals and groups</span>');
    var wa = g.whatsapp && !g.example
      ? '<a class="dc-wa" data-wa="' + id + '" href="' + esc(waLink(g.whatsapp) + "&text=" + encodeURIComponent(waMessage(g, null))) + '" target="_blank" rel="noopener" aria-label="Message ' + esc(g.name) + ' on WhatsApp">' + waIcon + '<span>WhatsApp</span></a>'
      : "";
    return '<article class="dir-card" data-card-id="' + id + '" data-group="' + esc(slug) + '">' +
      '<div class="dc-head">' + avatarHTML(g) +
        '<div class="dc-id">' +
          '<h3 class="dc-name"><a href="' + esc(groupHref(g)) + '">' + esc(g.name) + '</a></h3>' +
          (loc ? '<p class="dc-loc">' + esc(loc) + '</p>' : '') +
        '</div>' +
        '<span class="status ' + st.cls + '">' + esc(st.label) + '</span>' +
      '</div>' +
      (meta.length ? '<p class="dc-meta">' + meta.join("") + '</p>' : '') +
      (stats.length ? '<div class="dc-stats">' + stats.join("") + '</div>' : '') +
      datesHTML +
      dirPhotosHTML(g, id) +
      '<div class="dc-actions">' +
        '<a class="dc-view" href="' + esc(groupHref(g)) + '">' + esc(wordsFor(g).viewLabel) + '<span class="sr-only"> for ' + esc(g.name) + '</span></a>' +
        wa +
      '</div>' +
    '</article>';
  }

  function renderDirectory() {
    if (!dirEl) return;
    var D = window.PamoniDirectory;
    var publicGroups = groups.filter(function (g) { return g && !g.preview && !g.example; });
    var eligible = publicGroups.filter(function (g) {
      var catOk = state.cat === "All" || catOf(g) === state.cat;
      var q = state.q.trim().toLowerCase();
      if (!q) return catOk;
      var hay = [g.name, g.city, g.location, g.deliveryCoverage, g.state, groupStates(g).join(" "), g.country, g.coverage, catOf(g), g.deliveryAreas].join(" ").toLowerCase();
      return catOk && (hay.indexOf(q) !== -1 || D.search(g, q));
    });
    var ranked = D.rank(eligible, state.city);
    var chosen = state.city !== "All" ? ranked.filter(function (g) { return locationMatches(g, state.city); }) : ranked;
    var primary = chosen.slice(0, 6);
    var filler = state.city !== "All" && primary.length < 6
      ? D.rank(eligible.filter(function (g) { return !locationMatches(g, state.city); }), "All").slice(0, 6 - primary.length)
      : [];
    var shown = primary.length + filler.length;
    var html = "";
    function rows(list) { return '<div class="pl-home-list">' + D.list(list, ROOT) + '</div>'; }
    if (primary.length) html += rows(primary);
    if (state.city !== "All" && !primary.length && publicGroups.length) {
      var none = state.city === NATIONWIDE ? "No sellers or groups with nationwide delivery yet" : "No sellers or groups in " + esc(state.city) + " yet";
      if (state.q.trim() || state.cat !== "All") none = "No matching sellers or groups in " + esc(state.city);
      html += '<p class="pl-home-empty">' + none + '.</p>';
    }
    if (filler.length) {
      html += '<h3 class="pl-section-title">' + (state.city === NATIONWIDE ? "More sellers and groups" : "More from other states") + '</h3>' + rows(filler);
    }
    if (!shown) {
      var filtered = isFiltered();
      var title = filtered ? "No sellers or groups match these filters" : "No sellers or groups listed yet";
      html = '<div class="pl-home-list"><div class="pl-empty"><h3>' + title + '</h3>' +
        (filtered ? '<p>Try another search or choose all locations.</p>' : '<p>Know one? <a href="' + ROOT + '#list-group">Tell us</a></p>') +
        '</div></div>';
      if (filtered) html += '<div class="clear-row"><button class="btn btn-outline" type="button" id="clear-filters">Clear filters</button></div>';
    }
    dirEl.classList.add("directory-compact");
    dirEl.classList.remove("is-multi");
    dirEl.setAttribute("aria-busy", "false");
    dirEl.innerHTML = html;
    var see = document.getElementById("directory-see-all");
    if (see) {
      var params = new URLSearchParams();
      if (state.city !== "All") params.set("state", state.city);
      if (state.q.trim()) params.set("q", state.q.trim());
      var qs = params.toString();
      see.setAttribute("href", ROOT + "find" + (qs ? "?" + qs : ""));
    }
  }

  function applyDefaultPlans(root) {
    root.querySelectorAll(".listing[data-card-id]").forEach(function (card) {
      var g = cardData[card.getAttribute("data-card-id")];
      if (!g || g.example || typeof g.defaultPlan !== "number") return;
      var btn = card.querySelector('.plan[data-plan="' + g.defaultPlan + '"]');
      if (!btn || !btn.hasAttribute("aria-expanded")) return;
      btn.setAttribute("aria-pressed", "true");
      btn.setAttribute("aria-expanded", "true");
      var hint = card.querySelector(".plans-hint");
      if (hint) hint.textContent = "Selected: " + groupPlans(g)[g.defaultPlan].name;
      renderContents(card, g, g.defaultPlan);
      var wa = card.querySelector("[data-wa]");
      if (wa && g.whatsapp) wa.href = waLink(g.whatsapp) + "&text=" + encodeURIComponent(waMessage(g, groupPlans(g)[g.defaultPlan] || null));
    });
  }

  if (chipsEl) {
    (chipsEl.closest(".chips-wrap") || chipsEl).addEventListener("click", function (e) {
      var b = e.target.closest(".chip");
      if (!b) return;
      state.city = b.getAttribute("data-city");
      renderChips();
      renderDirectory();
      var wrap = chipsEl.closest(".chips-wrap") || chipsEl;
      var again = wrap.querySelector('[data-city="' + CSS.escape(state.city) + '"]');
      if (again) again.focus({ preventScroll: true });
      revealPressedChip(chipsEl);
    });
  }
  if (dirEl) {
    dirEl.addEventListener("click", function (e) {
      if (e.target.closest("#clear-filters")) {
        state.city = "All"; state.cat = "All"; state.q = "";
        if (searchEl) searchEl.value = "";
        renderChips(); renderCatChips(); renderDirectory();
        var first = (pinnedEl && pinnedEl.querySelector(".chip")) || (chipsEl && chipsEl.querySelector(".chip"));
        if (first) first.focus({ preventScroll: true });
        if (chipsEl) chipsEl.scrollLeft = 0;
      }
    });
  }
  if (catEl) {
    catEl.addEventListener("click", function (e) {
      var b = e.target.closest("[data-cat]");
      if (!b) return;
      state.cat = b.getAttribute("data-cat");
      renderCatChips();
      renderDirectory();
      var again = catEl.querySelector('[data-cat="' + CSS.escape(state.cat) + '"]');
      if (again) again.focus({ preventScroll: true });
    });
  }
  document.querySelectorAll("[data-goto-cat]").forEach(function (b) {
    b.addEventListener("click", function () {
      state.cat = b.getAttribute("data-goto-cat");
      renderCatChips();
      renderDirectory();
      var g = document.getElementById("groups");
      if (g) g.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
  if (searchEl) {
    searchEl.addEventListener("input", function () { state.q = searchEl.value; renderDirectory(); });
  }
  /* Scroll a chip row sideways so the pressed chip is fully visible (with room for the edge fade) */
  if (chipsEl) {
    var markScrolled = function () { chipsEl.classList.toggle("is-scrolled", chipsEl.scrollLeft > 2); };
    chipsEl.addEventListener("scroll", markScrolled, { passive: true });
    markScrolled();
  }
  function revealPressedChip(row) {
    if (!row || row.scrollWidth <= row.clientWidth + 1) return;
    if (pinnedEl && pinnedEl.querySelector('[aria-pressed="true"]')) {
      var keep = row.style.scrollSnapType; row.style.scrollSnapType = "none"; row.scrollLeft = 0; if (keep) row.style.scrollSnapType = keep;
      return;
    }
    var pressed = row.querySelector('[aria-pressed="true"]');
    if (!pressed) return;
    /* Snap points can pull the row back, so place it exactly with snapping off */
    var snap = row.style.scrollSnapType;
    row.style.scrollSnapType = "none";
    if (pressed === row.firstElementChild) { row.scrollLeft = 0; }
    else {
      var rr = row.getBoundingClientRect(), pr = pressed.getBoundingClientRect();
      var pad = 52;
      if (pr.right > rr.right - pad) row.scrollLeft += pr.right - (rr.right - pad);
      else if (pr.left < rr.left + 20) row.scrollLeft -= (rr.left + 20) - pr.left;
    }
    /* Never leave a chip half cut at the left edge: scroll on until that chip is fully hidden */
    var edge = row.getBoundingClientRect().left;
    var kids = row.children;
    for (var k = 0; k < kids.length; k++) {
      var kr = kids[k].getBoundingClientRect();
      if (kr.left < edge - 1 && kr.right > edge + 1) { row.scrollLeft += kr.right - edge; break; }
    }
    /* Leave snapping off: proximity snap would pull the row back to a chip edge */
    if (!row.style.scrollSnapType && snap) row.style.scrollSnapType = snap;
  }

  /* Hero preview: live locations only, using the same labels as the directory Location filter.
     Each one links to the directory with that location chosen. */
  function heroLocHref(c) {
    var href = "?loc=" + encodeURIComponent(c) + "#groups";
    try {
      var q = new URLSearchParams(location.search);
      q.set("loc", c);
      href = location.pathname + "?" + q.toString() + "#groups";
    } catch (err) {}
    return href;
  }
  function heroLocLabel(c) {
    return c === NATIONWIDE ? "See sellers and groups that deliver nationwide" : "See sellers and groups in " + c;
  }
  function isGroupOpen(g) {
    if (!g || g.example || g.preview || !g.name) return false;
    var cls = statusInfo(g).cls;
    return cls === "st-open" || cls === "st-filling";
  }
  function renderHeroCount() {
    var count = document.querySelector(".hp-preview");
    if (!count) return;
    var openCount = groups.filter(isGroupOpen).length;
    if (openCount > 0) {
      count.textContent = openCount + (openCount === 1 ? " group open" : " groups open");
      count.hidden = false;
    } else {
      count.hidden = true;
    }
  }
  function renderHeroLocations() {
    var el = document.getElementById("hp-locations");
    if (!el) return;
    var opts = locationOptions();
    el.innerHTML = opts.map(function (c) {
      return '<a class="hp-city" href="' + esc(heroLocHref(c)) + '" data-hp-loc="' + esc(c) + '" aria-label="' + esc(heroLocLabel(c)) + '">' + esc(c) + '</a>';
    }).join("");
    el.hidden = !opts.length;
  }

  /* Hero preview: one row per live group (up to 3), built from the same data as the directory.
     The static row in index.html is the no-script fallback for the first group. */
  var HP_SEAL = '<svg class="verified-seal" viewBox="0 0 24 24" aria-hidden="true"><path class="seal-shape" d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/><path class="seal-check" d="m9 12 2 2 4-4"/></svg>';
  function heroPriceHTML(g) {
    var low = lowestPlan(g);
    if (!low || !low.monthly) return "";
    var u = unitText(g, low);
    return '<span class="hp-price">From ' + esc(low.monthly) + (u.charAt(0) === "/" ? '<span>' + esc(u) + '</span>' : (u ? '<span> ' + esc(u.trim()) + '</span>' : '')) + '</span>';
  }
  function heroRowHTML(g) {
    var slug = groupSlug(g);
    var st = statusInfo(g);
    var photos = Array.isArray(g.photos) ? g.photos.filter(function (p) { return p && p.src && !p.flyer; }) : [];
    var src = g.logo || (photos[0] && photos[0].src) || "";
    var avatar = src
      ? '<img class="hp-avatar hp-avatar-photo" src="' + esc(avatarSrc(src)) + '" alt="" width="40" height="40" decoding="async">'
      : '<span class="hp-avatar" aria-hidden="true">' + esc(initials(g.name)) + '</span>';
    var meta = (catOf(g) ? '<span class="cat-pill">' + esc(catOf(g)) + '</span>' : '') + (g.city ? '<span>' + esc(g.city) + '</span>' : '');
    return '<div class="hp-row hp-row-live">' +
      '<a class="hp-row-link" href="' + esc(groupHref(g)) + '">' + avatar +
      '<div class="hp-main"><div class="hp-line"><span class="hp-name">' + esc(g.name) + '</span><span class="status ' + st.cls + '">' + esc(st.label) + '</span></div>' +
      (meta ? '<div class="hp-meta">' + meta + '</div>' : '') + '</div></a>' +
      '<div class="hp-side">' + heroPriceHTML(g) +
      (g.verified === false ? '' : '<button type="button" class="checked verify-open" data-verify-open aria-haspopup="dialog" aria-label="Verified. See what Verified means">' + HP_SEAL + 'Verified</button>') +
      '</div></div>';
  }
  function renderHeroThumb() {
    var rows = document.querySelector(".hp-rows");
    if (!rows || !groups.length) return;
    var live = groups.filter(function (g) { return g && !g.example && !g.preview && g.name; }).slice(0, 3);
    if (!live.length) return;
    rows.querySelectorAll(".hp-row-live").forEach(function (r) { r.parentNode.removeChild(r); });
    var anchor = rows.querySelector(".hp-row");
    live.forEach(function (g) {
      var wrap = document.createElement("div");
      wrap.innerHTML = heroRowHTML(g);
      var node = wrap.firstChild;
      if (anchor) rows.insertBefore(node, anchor); else rows.appendChild(node);
    });
    var hp = document.querySelector(".hp");
    if (hp) hp.setAttribute("aria-label", "Live groups on Pamoni: " + live.map(function (g) { return g.name + (g.city ? " in " + g.city : ""); }).join(", ") + ", and open founding spots for new Organizers.");
  }

  renderHeroLocations();
  renderHeroCount();
  renderHeroThumb();
  updateFilterVisibility();

  function applyLocParam() {
    var loc = "";
    try { loc = new URLSearchParams(location.search).get("loc") || ""; } catch (err) { loc = ""; }
    loc = loc.trim();
    if (!loc || !chipsEl || locationOptions().indexOf(loc) === -1) return false;
    var row = chipsEl.closest(".filter-row");
    if (row && row.hidden) return false;
    state.city = loc;
    return true;
  }
  function scrollToGroups() {
    var g = document.getElementById("groups");
    if (!g) return;
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    g.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }
  applyLocParam();
  renderChips();
  renderCatChips();
  renderDirectory();
  revealPressedChip(chipsEl);
  window.addEventListener("load", function () { revealPressedChip(chipsEl); });

  var hpLocEl = document.getElementById("hp-locations");
  if (hpLocEl) {
    hpLocEl.addEventListener("click", function (e) {
      var a = e.target.closest("[data-hp-loc]");
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      var loc = a.getAttribute("data-hp-loc");
      if (locationOptions().indexOf(loc) === -1) return;
      e.preventDefault();
      state.city = loc; state.cat = "All"; state.q = "";
      if (searchEl) searchEl.value = "";
      renderChips(); renderCatChips(); renderDirectory();
      try { history.pushState(history.state, "", a.getAttribute("href")); } catch (err) {}
      scrollToGroups();
      revealPressedChip(chipsEl);
      var h = document.getElementById("groups-title");
      if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
    });
  }
  window.addEventListener("popstate", function () {
    if (!chipsEl) return;
    var before = state.city;
    if (!applyLocParam()) {
      var loc = "";
      try { loc = new URLSearchParams(location.search).get("loc") || ""; } catch (err) {}
      if (!loc) state.city = "All";
    }
    if (state.city !== before) { renderChips(); renderDirectory(); revealPressedChip(chipsEl); }
  });

  /* Group pages: every group has its own page at /<slug>/ (built by scripts/build-group-pages.js).
     Old links like /?group=mimi are sent on to /mimi/, keeping the rest of the query (o=, m=, utm_...).
     On a group page, All groups goes back to the directory on the home page. */
  var singleEl = document.getElementById("single-group");
  var holderEl = document.getElementById("single-group-card");
  var route = { slug: "" };

  function urlGroupSlug() {
    var v = "";
    try { v = new URLSearchParams(location.search).get("group") || ""; } catch (err) { v = ""; }
    return v.trim().toLowerCase();
  }
  function findLiveGroup(slug) {
    for (var i = 0; i < groups.length; i++) { if (groupSlug(groups[i]) === slug) return groups[i]; }
    for (var j = 0; j < previewGroups.length; j++) { if (groupSlug(previewGroups[j]) === slug) return previewGroups[j]; }
    return null;
  }
  function jumpScroll(y) {
    try { window.scrollTo({ top: y, left: 0, behavior: "instant" }); } catch (err) { window.scrollTo(0, y); }
  }
  function setBrandLinks(single) {
    document.querySelectorAll(".site-header .brand, .site-footer .brand").forEach(function (a) { a.setAttribute("href", single ? ROOT : "#top"); });
    document.querySelectorAll(".footer-nav a[href^='#']").forEach(function (a) {
      var h = a.getAttribute("href");
      a.setAttribute("href", single ? ROOT + h : h.replace(/^\.\//, ""));
    });
  }
  function openGroupView(g, doTrack) {
    if (!singleEl || !holderEl) return;
    route.slug = groupSlug(g);
    document.body.classList.add("single-group-mode");
    document.body.classList.toggle("preview-group-mode", !!g.preview);
    if (g.verified === false) {
      var footNote = document.querySelector(".single-group-note");
      if (footNote) footNote.textContent = "Payments go directly to the Organizer, never to Pamoni.";
    }
    setPreviewRobots(!!g.preview);
    holderEl.innerHTML = cardHTML(g, {});
    applyDefaultPlans(holderEl);
    holderEl.querySelectorAll('a[href^="#"]').forEach(function (a) { a.setAttribute("href", ROOT + a.getAttribute("href")); });
    singleEl.hidden = false;
    setBrandLinks(true);
    if (doTrack) track("group_view", { group_slug: route.slug, group_name: g.name || "", city: g.city || "", category: g.category || "" });
  }
  function setPreviewRobots(on) {
    var meta = document.querySelector('meta[name="robots"]');
    if (meta && on) meta.setAttribute("content", "noindex, nofollow");
  }

  (function initRoute() {
    if (PAGE_GROUP) {
      var pg = findLiveGroup(PAGE_GROUP);
      if (pg) openGroupView(pg, true);
      return;
    }
    var slug = urlGroupSlug();
    if (!slug) return;
    var g = findLiveGroup(slug);
    if (!g || !singleEl || !holderEl) {
      var notice = document.getElementById("group-link-notice");
      if (notice) notice.hidden = false;
      try {
        var q0 = new URLSearchParams(location.search);
        q0.delete("group");
        var qs0 = q0.toString();
        history.replaceState(history.state, "", location.pathname + (qs0 ? "?" + qs0 : "") + location.hash);
      } catch (err) {}
      return;
    }
    var q;
    try { q = new URLSearchParams(location.search); } catch (err) { q = new URLSearchParams(); }
    q.delete("group");
    var qs = q.toString();
    location.replace(ROOT + groupPath(g) + "/" + (qs ? "?" + qs : "") + location.hash);
  })();

  /* Update or claim a listing sheet, and organizer tools links (?claim=slug, ?intent=tools) */
  var claimState = { slug: "", name: "" };
  function setClaim() { claimState.slug = ""; claimState.name = ""; }
  function findGroupBySlug(slug) {
    slug = String(slug || "").trim().toLowerCase();
    for (var i = 0; i < groups.length; i++) { if (groupSlug(groups[i]) === slug) return groups[i]; }
    for (var j = 0; j < previewGroups.length; j++) { if (groupSlug(previewGroups[j]) === slug) return previewGroups[j]; }
    return null;
  }

  var sheetRoot = document.getElementById("claim-sheet");
  var sheetEl = sheetRoot ? sheetRoot.querySelector(".sheet") : null;
  var claimForm = document.getElementById("claim-form");
  var sheetState = { group: null, opener: null, mode: "update", scrollY: 0, sent: false };

  var MODE_COPY = {
    update: {
      help: "Tell us what changed, like prices, items, dates or photos, or ask us to pause your listing. Nothing changes until we confirm with you.",
      label: "What would you like to update?",
      btn: "Send update request"
    },
    claim: {
      help: "Enter the WhatsApp number or social handle tied to this group so we can confirm you run it.",
      label: "Note (optional)",
      btn: "Request to claim"
    }
  };

  function groupLine(g) {
    var city = g && g.city ? String(g.city) : "";
    return String(g && g.name || "") + (city ? " (" + city + ")" : "");
  }

  function setClaimMode(mode) {
    mode = mode === "claim" ? "claim" : "update";
    sheetState.mode = mode;
    if (!claimForm) return;
    var radio = claimForm.querySelector('input[name="claim-type"][value="' + mode + '"]');
    if (radio) radio.checked = true;
    document.getElementById("claim-help").textContent = MODE_COPY[mode].help;
    document.getElementById("claim-changes-label").textContent = MODE_COPY[mode].label;
    var ta = document.getElementById("claim-changes");
    ta.placeholder = mode === "update" ? "For example, a new price, updated items or a new photo" : "Anything we should know, like your role in the group";
    var btn = document.getElementById("claim-submit");
    if (!btn.disabled) btn.textContent = MODE_COPY[mode].btn;
    if (mode === "claim") setErr("claim-changes", "e-claim-changes", "");
    var photos = document.getElementById("claim-photos");
    if (photos) photos.hidden = mode === "claim";
  }

  function resetClaimSheet() {
    if (!claimForm) return;
    claimForm.reset();
    ["claim-changes", "claim-phone", "claim-email"].forEach(function (id, i) {
      setErr(id, ["e-claim-changes", "e-claim-phone", "e-claim-email"][i], "");
    });
    document.getElementById("claim-send-error").hidden = true;
    var btn = document.getElementById("claim-submit");
    btn.disabled = false;
    setClaimMode("update");
    claimForm.hidden = false;
    document.getElementById("claim-done").hidden = true;
    document.getElementById("claim-foot-form").hidden = false;
    document.getElementById("claim-foot-done").hidden = true;
    sheetState.sent = false;
  }

  function lockScroll() {
    sheetState.scrollY = window.scrollY || window.pageYOffset || 0;
    document.body.classList.add("sheet-open");
  }
  function unlockScroll() {
    document.body.classList.remove("sheet-open");
  }

  function openClaimSheet(slug, opener) {
    var g = findGroupBySlug(slug);
    if (!g || !sheetRoot) return false;
    resetClaimSheet();
    sheetState.group = g;
    sheetState.opener = opener || null;
    document.getElementById("claim-sheet-sub").textContent = groupLine(g);
    var waPhotos = document.getElementById("claim-photo-wa");
    var mail = document.getElementById("claim-photo-mail");
    var gn = String(g.name || "my group");
    if (waPhotos) {
      waPhotos.href = waLink(PAMONI_WHATSAPP) + "&text=" + encodeURIComponent("Hi Pamoni, here are new photos for " + gn + ". ");
    }
    if (mail) {
      mail.setAttribute("data-email-subject", "New photos for " + gn);
      mail.setAttribute("data-email-body", "Hi Pamoni, here are new photos for " + gn + ".\n\n(Attach the photos to this email before sending.)");
      mail.setAttribute("href", waLink(PAMONI_WHATSAPP) + "&text=" + encodeURIComponent("Hi Pamoni, here are new photos for " + gn + ". "));
    }
    sheetEl.style.transform = "";
    sheetRoot.hidden = false;
    lockScroll();
    var first = document.getElementById("claim-changes");
    window.setTimeout(function () {
      var touch = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
      (touch ? sheetEl : first).focus({ preventScroll: true });
    }, 30);
    track("listing_claim_start", { group_slug: groupSlug(g), group_name: String(g.name || "") });
    return true;
  }

  function closeClaimSheet() {
    if (!sheetRoot || sheetRoot.hidden) return;
    sheetRoot.hidden = true;
    unlockScroll();
    window.scrollTo(0, sheetState.scrollY);
    var opener = sheetState.opener;
    if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
    resetClaimSheet();
  }

  if (sheetRoot) {
    function isSheetClose(target) {
      var n = target;
      if (n && n.nodeType === 3) n = n.parentNode;
      while (n && n !== sheetRoot) {
        if (n.getAttribute && n.hasAttribute("data-sheet-close")) return true;
        n = n.parentNode;
      }
      return false;
    }
    sheetRoot.addEventListener("click", function (e) {
      if (isSheetClose(e.target)) closeClaimSheet();
    });
    // Direct handlers on the X, so it closes even if another listener stops the click on the way up.
    var closeBtn = sheetRoot.querySelector(".sheet-close");
    if (closeBtn) {
      closeBtn.addEventListener("click", function (e) { e.preventDefault(); closeClaimSheet(); });
    }

    // Swipe down on the drag handle or header to close (phones)
    var drag = { on: false, y0: 0, dy: 0 };
    function dragStart(e) {
      if (!e.touches || e.touches.length !== 1) return;
      if (window.innerWidth >= 640) return;
      var t = e.target;
      if (!(t.closest && t.closest("[data-sheet-drag], .sheet-head")) || (t.closest && t.closest(".sheet-close"))) return;
      drag.on = true; drag.y0 = e.touches[0].clientY; drag.dy = 0;
      sheetEl.style.transition = "none";
    }
    function dragMove(e) {
      if (!drag.on) return;
      drag.dy = Math.max(0, e.touches[0].clientY - drag.y0);
      sheetEl.style.transform = "translateY(" + drag.dy + "px)";
    }
    function dragEnd() {
      if (!drag.on) return;
      drag.on = false;
      sheetEl.style.transition = "";
      sheetEl.style.transform = "";
      if (drag.dy > 80) closeClaimSheet();
    }
    sheetEl.addEventListener("touchstart", dragStart, { passive: true });
    sheetEl.addEventListener("touchmove", dragMove, { passive: true });
    sheetEl.addEventListener("touchend", dragEnd, { passive: true });
    sheetEl.addEventListener("touchcancel", dragEnd, { passive: true });
    claimForm.addEventListener("change", function (e) {
      if (e.target && e.target.name === "claim-type") setClaimMode(e.target.value);
    });
    document.addEventListener("keydown", function (e) {
      if (sheetRoot.hidden) return;
      if (e.key === "Escape") { e.preventDefault(); closeClaimSheet(); return; }
      if (e.key !== "Tab") return;
      var f = Array.prototype.slice.call(sheetEl.querySelectorAll('button, input, textarea, select, a[href]'))
        .filter(function (el) { return !el.disabled && el.tabIndex !== -1 && el.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === sheetEl)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });

    claimForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var g = sheetState.group;
      if (!g) return;
      var mode = sheetState.mode;
      var changes = val("claim-changes"), phone = val("claim-phone"), email = val("claim-email"), contact = val("claim-contact");
      var firstBad = null;
      function check(inputId, errId, msg, ok) { setErr(inputId, errId, ok ? "" : msg); if (!ok && !firstBad) firstBad = document.getElementById(inputId); }
      if (mode === "update") check("claim-changes", "e-claim-changes", "Tell us what you would like to update.", changes.length > 1);
      else setErr("claim-changes", "e-claim-changes", "");
      check("claim-phone", "e-claim-phone", "Enter a valid WhatsApp number, like 0803 000 0000.", validNGPhone(phone));
      if (email) check("claim-email", "e-claim-email", "Enter a valid email address.", /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));
      else setErr("claim-email", "e-claim-email", "");
      if (firstBad) { firstBad.focus({ preventScroll: true }); firstBad.scrollIntoView({ block: "center" }); return; }

      var gName = String(g.name || "");
      var slug = groupSlug(g);
      var payload = {
        access_key: WEB3FORMS_KEY,
        subject: (mode === "claim" ? "[Claim] " : "[Update] ") + gName,
        from_name: "Pamoni Website",
        request_type: mode,
        group_name: gName,
        group_slug: slug,
        changes: changes || "Not given",
        whatsapp: phone,
        contact_name: contact || "Not given"
      };
      if (email) { payload.email = email; payload.replyto = email; }
      else { payload.contact_email = "Not given"; }
      var isBot = !window.PamoniForms && val("claim-honey").length > 0;
      if (isBot) payload.botcheck = true;
      payload["Submitted at"] = new Date().toLocaleString("en-NG", { timeZone: "Africa/Lagos", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) + " WAT";
      var btn = document.getElementById("claim-submit");
      var errBox = document.getElementById("claim-send-error");
      errBox.hidden = true;
      btn.disabled = true;
      btn.textContent = "Sending...";

      function finish(ok) {
        btn.disabled = false;
        btn.textContent = MODE_COPY[mode].btn;
        if (!ok) { errBox.hidden = false; return; }
        if (!isBot) track("listing_update_request", { group_slug: slug, group_name: gName, request_type: mode });
        showClaimDone(mode, g, { changes: changes, phone: phone, email: email, contact: contact });
      }
      if (isBot) { finish(true); return; }
      var ctrl = typeof AbortController === "function" ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 15000) : null;
      fetch(FORM_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(payload),
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) { return res.ok && data && data.success === true; });
      }).then(function (ok) { clearTimeout(timer); finish(ok); }, function () { clearTimeout(timer); finish(false); });
    });
  }

  function showClaimDone(mode, g, d) {
    var gName = String(g.name || "");
    document.getElementById("claim-done-title").textContent = mode === "claim" ? "Claim request received" : "Update request received";
    document.getElementById("claim-done-copy").textContent = mode === "claim"
      ? "We will message you on WhatsApp or email to verify you run " + gName + " and link future updates to you."
      : "We will check it and update your page within 24 hours, then let you know on WhatsApp or email.";
    var rows = [
      ["Request", mode === "claim" ? "Claim this listing" : "Update details"],
      ["Group", groupLine(g)]
    ];
    if (d.changes) rows.push([mode === "claim" ? "Note" : "Changes", d.changes]);
    rows.push(["WhatsApp", d.phone]);
    if (d.email) rows.push(["Email", d.email]);
    if (d.contact) rows.push(["Name or handle", d.contact]);
    document.getElementById("claim-summary").innerHTML = rows.map(function (r) {
      return "<dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd>";
    }).join("");
    claimForm.hidden = true;
    document.getElementById("claim-foot-form").hidden = true;
    document.getElementById("claim-foot-done").hidden = false;
    var done = document.getElementById("claim-done");
    done.hidden = false;
    sheetRoot.querySelector(".sheet-scroll").scrollTop = 0;
    done.focus({ preventScroll: true });
    sheetState.sent = true;
  }

  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest(".claim-link") : null;
    if (!a) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
    e.preventDefault();
    openClaimSheet(a.getAttribute("data-claim"), a);
  });

  function stripClaimParam() {
    try {
      var q = new URLSearchParams(location.search);
      if (!q.has("claim") || !window.history || !history.replaceState) return;
      q.delete("claim");
      var qs = q.toString();
      history.replaceState(history.state, "", location.pathname + (qs ? "?" + qs : "") + (location.hash === "#list-group" ? "" : location.hash));
    } catch (err) {}
  }

  function applyLinkParams() {
    if (!form) return;
    var params;
    try { params = new URLSearchParams(location.search); } catch (err) { return; }
    var claim = params.get("claim");
    var wantIntent = (params.get("intent") || "").toLowerCase();
    if (claim) {
      var link = document.querySelector('.claim-link[data-claim="' + String(claim).trim().toLowerCase().replace(/"/g, "") + '"]');
      if (openClaimSheet(claim, link)) { stripClaimParam(); return; }
    }
    if (document.body.classList.contains("single-group-mode")) return;
    if (wantIntent && INTENT_META[wantIntent]) {
      setRole("organizer");
      setIntent(wantIntent);
      if (wantIntent === "tools" || wantIntent === "both") { pendingIntent = wantIntent; setDoes("group"); }
      if (wantIntent === "tools") track("tools_cta_land", { source: "link" });
    }
  }
  /* Organizer Tools card: founding spots left = 10 minus live groups (preview groups are not counted) */
  (function foundingSpots() {
    var card = document.getElementById("tools-spots");
    if (!card) return;
    var TOTAL = 10;
    var live = (Array.isArray(window.LIVE_GROUPS) ? window.LIVE_GROUPS : []).filter(function (g) {
      return g && !g.example && !g.preview && g.name;
    }).length;
    var left = Math.max(0, TOTAL - live);
    var taken = TOTAL - left;
    var cta = document.getElementById("tools-cta");
    if (cta) cta.textContent = left === 0 ? "Get started" : "Claim a founding spot";
    if (left === 0) {
      var h = document.getElementById("tools-heading");
      var l = document.getElementById("tools-line");
      if (h) h.textContent = "₦5,000 a month";
      if (l) l.textContent = "Payment Tracker, receipts and page updates for your group.";
      card.hidden = true;
      return;
    }
    document.getElementById("tools-spots-text").textContent = left + " of " + TOTAL + " founding spots left";
    document.getElementById("tools-spots-fill").style.width = (taken / TOTAL * 100) + "%";
    card.hidden = false;
  })();

  /* Runs after this whole script has set up the form (deferred scripts run before DOMContentLoaded). */
  window.setTimeout(applyLinkParams, 0);

  /* Leave a review (members with their personal link only) */
  function rvBox(el) { return el.closest(".rv-leave"); }
  document.addEventListener("click", function (e) {
    var open = e.target.closest ? e.target.closest("[data-rv-open]") : null;
    if (open) {
      var box = rvBox(open);
      var f = box.querySelector("[data-rv-form]");
      f.hidden = false;
      open.hidden = true;
      open.setAttribute("aria-expanded", "true");
      var ta = f.querySelector("textarea");
      if (ta) ta.focus({ preventScroll: true });
      return;
    }
    var cancel = e.target.closest ? e.target.closest("[data-rv-cancel]") : null;
    if (cancel) {
      var box2 = rvBox(cancel);
      var f2 = box2.querySelector("[data-rv-form]");
      var btn2 = box2.querySelector("[data-rv-open]");
      f2.reset();
      f2.hidden = true;
      btn2.hidden = false;
      btn2.setAttribute("aria-expanded", "false");
      btn2.focus({ preventScroll: true });
    }
  });
  document.addEventListener("submit", function (e) {
    var f = e.target;
    if (!f || !f.hasAttribute || !f.hasAttribute("data-rv-form")) return;
    e.preventDefault();
    var section = f.closest(".reviews");
    var slug = section ? section.getAttribute("data-review-slug") : "";
    var g = findGroupBySlug(slug);
    var ta = f.querySelector("textarea");
    var err = f.querySelector(".error");
    var text = ta.value.trim();
    if (text.length < 3) {
      ta.setAttribute("aria-invalid", "true");
      err.textContent = "Write a few words about your experience.";
      err.hidden = false;
      ta.focus({ preventScroll: true });
      return;
    }
    ta.removeAttribute("aria-invalid");
    err.hidden = true;
    var sel = f.querySelector("select");
    var honey = f.querySelector('input[name="botcheck"]');
    var isBot = !window.PamoniForms && !!(honey && honey.value.length);
    var gName = g ? String(g.name || "") : slug;
    var now = new Date();
    var payload = {
      access_key: WEB3FORMS_KEY,
      subject: "[Review] " + gName,
      from_name: "Pamoni Website",
      request_type: "member review",
      group_name: gName,
      group_slug: slug,
      member_id: f.getAttribute("data-member-id") || "",
      member_first_name: f.getAttribute("data-member-name") || "Not given",
      package: sel ? sel.value : "Not given",
      month: now.toLocaleString("en-NG", { timeZone: "Africa/Lagos", month: "short", year: "numeric" }),
      review: text
    };
    if (isBot) payload.botcheck = true;
    payload["Submitted at"] = now.toLocaleString("en-NG", { timeZone: "Africa/Lagos", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) + " WAT";
    var sendBtn = f.querySelector('button[type="submit"]');
    var sendErr = f.querySelector(".rv-send-error");
    sendErr.hidden = true;
    sendBtn.disabled = true;
    sendBtn.textContent = "Sending...";
    function finish(ok) {
      sendBtn.disabled = false;
      sendBtn.textContent = "Send review";
      if (!ok) { sendErr.hidden = false; return; }
      if (!isBot) track("member_review_sent", { group_slug: slug, group_name: gName });
      f.hidden = true;
      var done = rvBox(f).querySelector("[data-rv-done]");
      done.hidden = false;
      done.focus({ preventScroll: true });
    }
    if (isBot) { finish(true); return; }
    var ctrl = typeof AbortController === "function" ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 15000) : null;
    fetch(FORM_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(payload),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) { return res.ok && data && data.success === true; });
    }).then(function (ok) { clearTimeout(timer); finish(ok); }, function () { clearTimeout(timer); finish(false); });
  });

  /* Scroll buttons (demo CTA) */
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-scroll]");
    if (!t) return;
    var el = document.querySelector(t.getAttribute("data-scroll"));
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  /* Mobile nav */
  var toggle = document.querySelector(".menu-toggle");
  var nav = document.getElementById("site-nav");
  function setNav(open) {
    if (!toggle || !nav) return;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    nav.classList.toggle("is-open", open);
  }
  if (toggle && nav) {
    toggle.addEventListener("click", function () { setNav(toggle.getAttribute("aria-expanded") !== "true"); });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) setNav(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && nav.classList.contains("is-open")) { setNav(false); toggle.focus(); } });
    document.addEventListener("click", function (e) { if (nav.classList.contains("is-open") && !nav.contains(e.target) && !toggle.contains(e.target)) setNav(false); });
    window.addEventListener("resize", function () { if (window.innerWidth > 860) setNav(false); });
  }

  /* Tabs (each tablist works on its own) */
  document.querySelectorAll('[role="tablist"]').forEach(function (list) {
    var tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
    function selectTab(tab) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        var p = document.getElementById(t.getAttribute("aria-controls"));
        if (p) p.hidden = !on;
      });
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { selectTab(t); });
      t.addEventListener("keydown", function (e) {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        e.preventDefault();
        var next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
        selectTab(next); next.focus();
      });
    });
  });

  /* FAQ accordion (animated) */
  document.querySelectorAll(".acc-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var open = btn.getAttribute("aria-expanded") === "true";
      if (!open) {
        var group = btn.closest(".accordion") || document;
        group.querySelectorAll('.acc-btn[aria-expanded="true"]').forEach(function (other) {
          if (other === btn) return;
          other.setAttribute("aria-expanded", "false");
          var op = document.getElementById(other.getAttribute("aria-controls"));
          if (!op) return;
          op.classList.remove("is-open");
          op.setAttribute("aria-hidden", "true");
          op.setAttribute("inert", "");
        });
      }
      btn.setAttribute("aria-expanded", String(!open));
      var panel = document.getElementById(btn.getAttribute("aria-controls"));
      if (!panel) return;
      panel.classList.toggle("is-open", !open);
      panel.setAttribute("aria-hidden", String(open));
      if (open) panel.setAttribute("inert", ""); else panel.removeAttribute("inert");
    });
  });
  document.querySelectorAll(".acc-panel").forEach(function (p) { p.hidden = false; p.setAttribute("aria-hidden", "true"); p.setAttribute("inert", ""); });

  /* Application form: short step 1, optional step 2 after a successful send */
  var form = document.getElementById("apply-form");
  var confirmBox = document.getElementById("confirm");
  var summaryEl = document.getElementById("summary");
  var switchMember = document.getElementById("switch-member");
  var step1 = document.getElementById("step1-fields");
  var step2 = document.getElementById("step2-fields");
  var roleSwitch = form ? form.querySelector(".role-switch") : null;

  var INTENT_META = {
    founding: { label: "Founding listing (free)", tag: "[Founding]" },
    tools: { label: "Organizer tools early access", tag: "[Tools]" },
    both: { label: "Both", tag: "[Founding + Tools]" }
  };
  var DOES_LABEL = { sell: "I sell foodstuff", errands: "I run market errands", group: "I run a food group" };
  var pendingRef = null;   /* set after step 1 is sent; step 2 and the done screen use it */
  var pendingIntent = "";  /* ?intent=tools or a tools link, applied in step 2 */

  function role() {
    var r = form && form.querySelector('input[name="role"]:checked');
    return r ? r.value : "organizer";
  }
  function does() {
    var r = form && form.querySelector('input[name="does"]:checked');
    return r ? r.value : "";
  }
  function isGroupRunner() { return does() === "group"; }
  function intent() {
    var r = form && form.querySelector('input[name="intent"]:checked');
    return (r && INTENT_META[r.value]) ? r.value : "founding";
  }
  function groupSize() {
    var r = form && form.querySelector('input[name="groupSize"]:checked');
    return r ? r.value : "";
  }
  function catVal(id) {
    var box = document.getElementById(id);
    var r = box && box.querySelector('input[type="radio"]:checked');
    return r ? r.value : "";
  }
  function setCat(id, value) {
    var box = document.getElementById(id);
    if (!box) return;
    var r = Array.prototype.filter.call(box.querySelectorAll('input[type="radio"]'), function (x) { return x.value === value; })[0];
    if (r) { r.checked = true; r.dispatchEvent(new Event("change", { bubbles: true })); }
  }
  function setIntent(v) {
    if (!form || !INTENT_META[v]) return;
    var input = form.querySelector('input[name="intent"][value="' + v + '"]');
    if (input) input.checked = true;
    var showSize = v === "tools" || v === "both";
    var sizeWrap = document.getElementById("size-wrap");
    if (sizeWrap) {
      sizeWrap.hidden = !showSize;
      if (!showSize) sizeWrap.querySelectorAll('input[name="groupSize"]').forEach(function (r) { r.checked = false; });
    }
  }
  function setDoes(v) {
    if (!form || !DOES_LABEL[v]) return;
    var input = form.querySelector('input[name="does"][value="' + v + '"]');
    if (input) input.checked = true;
    syncDoes();
  }
  /* Category chips: show the six most common, a More chip for the rest.
     Market runners picking "I run market errands" get that category preselected and the chips collapsed. */
  var CAT_MAIN = ["Fresh produce sellers", "Meat and protein shares", "Farm direct", "Bulk buying", "Foodstuff savings", "Food marts and wholesalers"];
  var catExpanded = false;
  var catOpenedByUser = false;
  function syncCats() {
    var box = document.getElementById("f-cat");
    if (!box) return;
    var picked = catVal("f-cat");
    var collapsed = does() === "errands" && picked === "Market runners" && !catOpenedByUser;
    var field = box.parentElement;
    var label = document.getElementById("f-cat-label");
    var pickedRow = document.getElementById("f-cat-picked");
    box.hidden = collapsed;
    if (label) label.hidden = collapsed;
    if (pickedRow) pickedRow.hidden = !collapsed;
    if (field) field.classList.toggle("is-collapsed", collapsed);
    var more = document.getElementById("f-cat-more");
    var showAll = catExpanded;
    Array.prototype.forEach.call(box.querySelectorAll(".chip-opt"), function (opt) {
      var v = opt.querySelector("input").value;
      var main = CAT_MAIN.indexOf(v) !== -1;
      opt.hidden = !(main || showAll || v === picked);
    });
    if (more) {
      var anyHidden = Array.prototype.some.call(box.querySelectorAll(".chip-opt"), function (o) { return o.hidden; });
      more.hidden = showAll || !anyHidden;
      more.setAttribute("aria-expanded", showAll ? "true" : "false");
    }
  }
  function syncDoes() {
    var org2 = document.getElementById("org-step2");
    if (org2) org2.hidden = !isGroupRunner();
    var err = document.getElementById("e-do");
    if (does() && err) { err.hidden = true; err.textContent = ""; }
    syncCats();
  }
  function setRole(v) {
    if (!form) return;
    var input = form.querySelector('input[name="role"][value="' + v + '"]');
    if (input) input.checked = true;
    document.getElementById("organizer-fields").hidden = v !== "organizer";
    document.getElementById("member-fields").hidden = v !== "member";
    var btn = document.getElementById("submit-btn");
    if (btn) btn.textContent = v === "member" ? "Join the waitlist" : "Get my free page";
    var fine = document.getElementById("form-fine");
    if (fine) fine.textContent = v === "member" ? "We'll message you on WhatsApp when sellers and groups open near you." : "We'll message you on WhatsApp to set up your page.";
  }
  if (form) {
    form.querySelectorAll('input[name="role"]').forEach(function (r) { r.addEventListener("change", function () { setRole(r.value); }); });
    form.querySelectorAll('input[name="intent"]').forEach(function (r) { r.addEventListener("change", function () { setIntent(r.value); }); });
    form.querySelectorAll('input[name="does"]').forEach(function (r) {
      r.addEventListener("change", function () {
        catOpenedByUser = false;
        if (r.value === "errands") {
          if (!catVal("f-cat") || catVal("f-cat") === "Market runners") setCat("f-cat", "Market runners");
        } else if (catVal("f-cat") === "Market runners" && r.getAttribute("data-auto-cat") !== "keep") {
          /* keep a choice the person made themselves */
        }
        syncDoes();
      });
    });
    var catBox = document.getElementById("f-cat");
    if (catBox) catBox.addEventListener("change", function () { setErr("f-cat", "e-cat", ""); });
    if (catBox) catBox.addEventListener("change", function () { syncCats(); });
    var moreBtn = document.getElementById("f-cat-more");
    if (moreBtn) moreBtn.addEventListener("click", function () {
      catExpanded = true;
      syncCats();
      var first = Array.prototype.filter.call(catBox.querySelectorAll(".chip-opt"), function (o) { return CAT_MAIN.indexOf(o.querySelector("input").value) === -1; })[0];
      if (first) first.querySelector("input").focus({ preventScroll: true });
    });
    var changeBtn = document.getElementById("f-cat-change");
    if (changeBtn) changeBtn.addEventListener("click", function () {
      catOpenedByUser = true;
      syncCats();
      var cur = catBox.querySelector("input:checked") || catBox.querySelector("input");
      if (cur) cur.focus({ preventScroll: true });
    });
    syncCats();
    setIntent(intent());
    setRole(role());
  }
  document.addEventListener("click", function (e) {
    var link = e.target.closest('a[data-intent], button[data-scroll="#list-group"]');
    if (!link) return;
    var targetIntent = link.getAttribute("data-intent") || "founding";
    if (pendingRef) return;
    setRole("organizer");
    if (targetIntent === "tools" || targetIntent === "both") { pendingIntent = targetIntent; setDoes("group"); }
    setIntent(targetIntent);
    var emptyCat = link.getAttribute("data-empty-cat");
    if (emptyCat && emptyCat !== "All") setCat("f-cat", emptyCat);
    if (confirmBox && !confirmBox.hidden) { confirmBox.hidden = true; form.hidden = false; }
  });
  if (switchMember) {
    switchMember.addEventListener("click", function () {
      setRole("member");
      if (confirmBox && !confirmBox.hidden) { confirmBox.hidden = true; form.hidden = false; }
      var f = document.getElementById("m-name");
      if (f) f.focus();
    });
  }

  /* Plans field wording per category, plus one optional date question for some categories */
  var FORM_CAT_WORDS = {
    "Fresh produce sellers": { label: "Items and prices today", placeholder: "Basket of tomatoes, price", hint: "You can update prices later on WhatsApp." },
    "Farm direct": { label: "Products, minimum order and prices", placeholder: "Bag of rice 50kg, minimum order, price", date: "Harvest or supply days" },
    "Meat and protein shares": { label: "Slot prices and sharing day", placeholder: "Full slot, price, sharing day", date: "Next sharing date", dateType: "date" },
    "Soup and kitchen prep": { label: "Packs and prices", placeholder: "Blended pepper 1 litre, price" }
  };
  (function categoryFormWords() {
    var sel = document.getElementById("f-cat");
    if (!sel) return;
    var label = document.getElementById("f-plans-label");
    var plans = document.getElementById("f-plans");
    var hint = document.getElementById("f-plans-hint");
    var dateWrap = document.getElementById("f-extra-date-wrap");
    var dateLabel = document.getElementById("f-extra-date-label");
    var dateInput = document.getElementById("f-extra-date");
    var base = { label: label ? label.textContent : "", placeholder: plans ? plans.getAttribute("placeholder") : "" };
    function sync() {
      var w = FORM_CAT_WORDS[catVal("f-cat")] || {};
      if (label) label.textContent = w.label || base.label;
      if (plans) plans.setAttribute("placeholder", w.placeholder || base.placeholder);
      if (hint) { hint.textContent = w.hint || ""; hint.hidden = !w.hint; }
      if (dateWrap && dateInput) {
        var showDate = !!w.date;
        if (!showDate) dateInput.value = "";
        dateWrap.hidden = !showDate;
        if (showDate) {
          if (dateLabel) dateLabel.textContent = w.date;
          dateInput.type = w.dateType === "date" ? "date" : "text";
          if (dateInput.type === "text") { dateInput.setAttribute("maxlength", "80"); dateInput.setAttribute("placeholder", "For example, every Saturday"); }
          else { dateInput.removeAttribute("placeholder"); }
        }
      }
    }
    sel.addEventListener("change", sync);
    sync();
  })();

  function extraDateLabel() { var l = document.getElementById("f-extra-date-label"); return l ? l.textContent : "Date"; }
  function extraDateText() {
    var wrap = document.getElementById("f-extra-date-wrap");
    var v = val("f-extra-date");
    if (!wrap || wrap.hidden || !v) return "";
    var inp = document.getElementById("f-extra-date");
    return inp && inp.type === "date" ? niceDate(v) : v;
  }

  /* Location: Nigeria only for now, so the form asks for the state */
  var NG_STATES = ["Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno", "Cross River", "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu", "FCT (Abuja)", "Gombe", "Imo", "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi", "Kogi", "Kwara", "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo", "Plateau", "Rivers", "Sokoto", "Taraba", "Yobe", "Zamfara"];
  (function fillLocationSelects() {
    Array.prototype.forEach.call(document.querySelectorAll("select[data-loc-states]"), function (sel) {
      var first = sel.options.length ? sel.options[0].outerHTML : "";
      sel.innerHTML = first + NG_STATES.map(function (st) { return '<option value="' + esc(st) + '">' + esc(st) + "</option>"; }).join("");
    });
  })();

  function show(id, on) { var el = document.getElementById(id); if (el) el.hidden = !on; }

  function makeLocation(prefix, isOrganizer) {
    var loc = { p: prefix, extra: [], organizer: !!isOrganizer };
    loc.coverage = function () {
      if (!isOrganizer) return "";
      var r = document.querySelector('input[name="coverage"]:checked');
      return r ? r.value : "Single state";
    };
    loc.syncCoverage = function () {
      var multi = loc.coverage() === "Multiple states";
      show("f-extra-wrap", multi);
      if (!multi) setErr("f-extra", "e-extra", "");
      if (multi) loc.renderExtra();
    };
    loc.renderExtra = function () {
      var sel = document.getElementById("f-extra"), list = document.getElementById("f-extra-chips");
      if (!sel || !list) return;
      var primary = val("f-state");
      loc.extra = loc.extra.filter(function (st) { return st !== primary; });
      sel.innerHTML = '<option value="" selected>Add another state...</option>' + NG_STATES.filter(function (st) {
        return st !== primary && loc.extra.indexOf(st) === -1;
      }).map(function (st) { return '<option value="' + esc(st) + '">' + esc(st) + "</option>"; }).join("");
      list.innerHTML = loc.extra.map(function (st) {
        return '<li class="state-chip"><span>' + esc(st) + '</span><button type="button" class="state-chip-x" data-remove-state="' + esc(st) + '" aria-label="Remove ' + esc(st) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button></li>';
      }).join("");
      list.hidden = !loc.extra.length;
    };
    loc.addExtra = function (st) {
      if (!st || NG_STATES.indexOf(st) === -1) return;
      if (st === val("f-state") || loc.extra.indexOf(st) !== -1) return;
      loc.extra.push(st);
      loc.extra.sort(function (a, b) { return NG_STATES.indexOf(a) - NG_STATES.indexOf(b); });
      setErr("f-extra", "e-extra", "");
      loc.renderExtra();
    };
    loc.reset = function () {
      loc.extra = [];
      var cov = document.querySelector('input[name="coverage"][value="Single state"]');
      if (isOrganizer && cov) cov.checked = true;
      if (isOrganizer) loc.syncCoverage();
    };
    if (isOrganizer) {
      Array.prototype.forEach.call(document.querySelectorAll('input[name="coverage"]'), function (r) {
        r.addEventListener("change", loc.syncCoverage);
      });
      var stEl = document.getElementById("f-state");
      if (stEl) stEl.addEventListener("change", function () { if (loc.coverage() === "Multiple states") loc.renderExtra(); });
      var exEl = document.getElementById("f-extra");
      if (exEl) exEl.addEventListener("change", function () { var v = exEl.value; loc.addExtra(v); exEl.value = ""; });
      var chips = document.getElementById("f-extra-chips");
      if (chips) chips.addEventListener("click", function (e) {
        var b = e.target.closest ? e.target.closest("[data-remove-state]") : null;
        if (!b) return;
        var st = b.getAttribute("data-remove-state");
        loc.extra = loc.extra.filter(function (x) { return x !== st; });
        loc.renderExtra();
        var sel = document.getElementById("f-extra");
        if (sel) sel.focus({ preventScroll: true });
      });
      loc.syncCoverage();
    }
    return loc;
  }
  var orgLoc = makeLocation("f", true);
  var memLoc = makeLocation("m", false);

  function phoneMsg() { return "Enter a valid WhatsApp number, like 0803 000 0000."; }
  function validNGPhone(v) {
    var d = String(v || "").replace(/[\s\-().]/g, "");
    if (d.charAt(0) === "+") d = d.slice(1);
    if (/^234[789]\d{9}$/.test(d)) return true;
    if (/^0[789]\d{9}$/.test(d)) return true;
    return false;
  }
  function niceDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    if (!m) return iso;
    var months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return parseInt(m[3], 10) + " " + months[parseInt(m[2], 10) - 1] + " " + m[1];
  }

  var startEl = document.getElementById("org-start");
  if (startEl) {
    var now = new Date();
    var pad = function (n) { return (n < 10 ? "0" : "") + n; };
    startEl.min = now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate());
  }

  function val(id) { var el = document.getElementById(id); return el ? el.value.trim() : ""; }
  function setErr(inputId, errId, msg) {
    var input = document.getElementById(inputId), err = document.getElementById(errId);
    if (!err) return;
    if (input && input.tagName !== "DIV") {
      if (msg) { input.setAttribute("aria-invalid", "true"); input.setAttribute("aria-describedby", errId); }
      else input.removeAttribute("aria-invalid");
    }
    if (msg) { err.textContent = msg; err.hidden = false; }
    else { err.hidden = true; err.textContent = ""; }
  }
  function focusBad(el) {
    if (!el) return;
    var target = el.tagName === "DIV" || el.tagName === "FIELDSET" ? el.querySelector("input, select, textarea") : el;
    if (target) target.focus({ preventScroll: true });
    el.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  function newRef() {
    var chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", out = "";
    for (var i = 0; i < 6; i++) out += chars.charAt(Math.floor(Math.random() * chars.length));
    return "PM-" + out;
  }
  function stamp() {
    return new Date().toLocaleString("en-NG", { timeZone: "Africa/Lagos", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) + " WAT";
  }
  function busy(btn, on, label) {
    if (!btn) return null;
    if (on) { btn.disabled = true; btn.setAttribute("data-label", btn.textContent); btn.textContent = "Sending..."; form.setAttribute("aria-busy", "true"); return setTimeout(function () { btn.textContent = "Still sending..."; }, 5000); }
    btn.disabled = false; btn.textContent = label || btn.getAttribute("data-label") || btn.textContent; form.removeAttribute("aria-busy");
    return null;
  }

  function showStep2(ref) {
    pendingRef = ref;
    step1.hidden = true;
    if (roleSwitch) roleSwitch.hidden = true;
    step2.hidden = false;
    if (pendingIntent) setIntent(pendingIntent);
    syncDoes();
    var head = document.getElementById("step2-head");
    window.requestAnimationFrame(function () {
      step2.scrollIntoView({ behavior: "smooth", block: "start" });
      if (head) head.focus({ preventScroll: true });
    });
  }

  function showDone(ref, added) {
    var box = confirmBox;
    var isMember = ref.isMember;
    box.classList.remove("is-fallback");
    document.getElementById("confirm-title").textContent = isMember ? "You're on the waitlist" : "Thanks, we have your details";
    document.getElementById("confirm-copy").textContent = isMember
      ? "We'll message you on WhatsApp when sellers and groups open near you."
      : (added ? "We'll message you on WhatsApp to set up your page." : "We'll message you on WhatsApp to set up your page. You can send prices, photos or anything else there.");
    document.getElementById("copy-btn").hidden = true;
    var waHide = document.getElementById("fallback-wa");
    if (waHide) waHide.hidden = true;
    document.getElementById("again-btn").hidden = false;
    document.getElementById("edit-btn").hidden = true;
    var backTop = document.getElementById("confirm-back");
    if (backTop) backTop.hidden = false;
    var xBtn = document.getElementById("x-link");
    if (xBtn) { xBtn.textContent = "Follow @usepamoni on X"; xBtn.hidden = false; }
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    form.hidden = true;
    box.hidden = false;
    window.requestAnimationFrame(function () {
      box.scrollIntoView({ behavior: "smooth", block: "start" });
      box.focus({ preventScroll: true });
    });
  }

  function showFallback(lines) {
    var box = confirmBox;
    box.classList.add("is-fallback");
    summaryEl.textContent = lines.join("\n");
    document.getElementById("confirm-title").textContent = "We could not send your form";
    document.getElementById("confirm-copy").textContent = "We could not send your form right now. Tap below to send the same details on WhatsApp instead.";
    var waBtn = document.getElementById("fallback-wa");
    if (waBtn) { waBtn.href = waLink(PAMONI_WHATSAPP) + "&text=" + encodeURIComponent(lines.join("\n")); waBtn.hidden = false; }
    document.getElementById("copy-btn").hidden = false;
    document.getElementById("again-btn").hidden = true;
    document.getElementById("edit-btn").hidden = false;
    var backTop = document.getElementById("confirm-back");
    if (backTop) backTop.hidden = true;
    var xBtn = document.getElementById("x-link");
    if (xBtn) xBtn.hidden = true;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    form.hidden = true;
    box.hidden = false;
    window.requestAnimationFrame(function () {
      box.scrollIntoView({ behavior: "smooth", block: "start" });
      box.focus({ preventScroll: true });
    });
  }

  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (pendingRef) { submitStep2(); return; }
      var lines = [], firstBad = null;
      function check(inputId, errId, msg, ok) { setErr(inputId, errId, ok ? "" : msg); if (!ok && !firstBad) firstBad = document.getElementById(inputId); }
      var isMember = role() === "member";
      var payload, ref = newRef();

      if (!isMember) {
        var name = val("f-name"), phone = val("f-phone"), state = val("f-state"), cat = catVal("f-cat"), what = does();
        check("do-wrap", "e-do", "Choose what you do.", !!what);
        check("f-name", "e-name", "Enter your name or business name.", name.length > 1);
        check("f-cat", "e-cat", "Choose what you sell.", cat.length > 0);
        check("f-state", "e-state", "Select your state.", state.length > 0);
        check("f-phone", "e-phone", phoneMsg(), validNGPhone(phone));
        lines = ["Pamoni listing request", "", "Reference: " + ref, "What they do: " + (DOES_LABEL[what] || ""), "Name: " + name, "Category: " + cat, "State: " + state];
        if (val("f-market")) lines.push("Area or market: " + val("f-market"));
        lines.push("WhatsApp: " + phone);
        payload = {
          access_key: WEB3FORMS_KEY,
          subject: "[Step 1] " + ref + " Pamoni listing: " + name + " (" + state + ")",
          from_name: "Pamoni Website",
          Reference: ref,
          Step: "1 of 2",
          Role: "Seller or Organizer",
          "What they do": DOES_LABEL[what] || "Not given",
          "Name or business": name,
          Category: cat,
          Country: "Nigeria",
          State: state || "Not given",
          "Area or market": val("f-market") || "Not given",
          WhatsApp: phone
        };
        if (pendingIntent) payload["Came from"] = pendingIntent === "tools" ? "Organizer tools link" : "Founding and tools link";
      } else {
        var mn = val("m-name"), mct = val("m-contact"), mcat = catVal("m-cat"), mstate = val("m-state"), marea = val("m-area");
        check("m-name", "e-mname", "Enter your name.", mn.length > 1);
        check("m-state", "e-mstate", "Select your state.", mstate.length > 0);
        check("m-contact", "e-mcontact", phoneMsg(), validNGPhone(mct));
        lines = ["Pamoni buyer waitlist", "", "Name: " + mn, "State: " + mstate];
        if (marea) lines.push("City or area: " + marea);
        if (mcat) lines.push("Looking for: " + mcat);
        lines.push("WhatsApp: " + mct);
        payload = {
          access_key: WEB3FORMS_KEY,
          subject: "New Pamoni buyer waitlist: " + mstate + (marea ? ", " + marea : ""),
          from_name: "Pamoni Website",
          Role: "Buyer waitlist",
          Name: mn,
          Country: "Nigeria",
          State: mstate || "Not given",
          "City or area": marea || "Not given",
          "Looking for": mcat || "Any food",
          WhatsApp: mct
        };
      }
      if (firstBad) { focusBad(firstBad); return; }
      payload["Submitted at"] = stamp();
      var isBot = !window.PamoniForms && val("f-honey").length > 0;
      var btn = document.getElementById("submit-btn");
      var label = btn.textContent;
      var t = busy(btn, true);
      (isBot ? Promise.resolve(true) : sendSubmission(payload)).then(function (ok) {
        if (!ok) { showFallback(lines); return; }
        if (!isBot) track("lead_submit", { role: isMember ? "member" : "organizer", intent: isMember ? "waitlist" : (DOES_LABEL[does()] || "") });
        if (isMember) { showDone({ isMember: true }, false); return; }
        showStep2({ ref: ref, name: name, state: state, isMember: false, lines: lines });
      }, function () {
        showFallback(lines);
      }).then(function () {
        clearTimeout(t);
        busy(btn, false, label);
      });
    });
  }

  function submitStep2() {
    var ref = pendingRef;
    if (!ref) return;
    var errBox = document.getElementById("e-step2");
    if (errBox) errBox.hidden = true;
    var firstBad = null;
    function check(inputId, errId, msg, ok) { setErr(inputId, errId, ok ? "" : msg); if (!ok && !firstBad) firstBad = document.getElementById(inputId); }
    var group = isGroupRunner();
    var plans = val("f-plans"), areas = val("f-areas"), email = val("f-email"), social = val("f-social");
    var cov = orgLoc.coverage(), extra = cov === "Multiple states" ? orgLoc.extra.slice() : [];
    var curIntent = group ? intent() : "founding";
    var start = group ? val("org-start") : "";
    if (cov === "Multiple states") check("f-extra", "e-extra", "Add at least one more state, or choose One state.", extra.length > 0);
    if (email) check("f-email", "e-email", "Enter a valid email address.", /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));
    else setErr("f-email", "e-email", "");
    if (firstBad) { focusBad(firstBad); return; }
    var payload = {
      access_key: WEB3FORMS_KEY,
      subject: "[Step 2] " + ref.ref + " Pamoni listing details: " + ref.name + " (" + ref.state + ")",
      from_name: "Pamoni Website",
      Reference: ref.ref,
      Step: "2 of 2 (extra details)",
      "Name or business": ref.name,
      State: ref.state,
      "Prices or plans": plans || "Not given",
      "Delivery areas": areas || "Not given",
      Coverage: cov,
      "Other states": extra.length ? extra.join(", ") : "None",
      Email: email || "Not given",
      "Social page": social || "Not given"
    };
    if (extraDateText()) payload[extraDateLabel()] = extraDateText();
    if (group) {
      payload["Applying for"] = INTENT_META[curIntent].label;
      payload["Start date"] = start ? niceDate(start) : "Not given";
      payload["Payment schedule"] = val("f-sched");
      if ((curIntent === "tools" || curIntent === "both") && groupSize()) payload["Current group size"] = groupSize();
    }
    if (email) payload.replyto = email;
    payload["Submitted at"] = stamp();
    var btn = document.getElementById("step2-btn");
    var label = btn.textContent;
    var t = busy(btn, true);
    sendSubmission(payload).then(function (ok) {
      if (ok) { track("lead_step2", { intent: group ? curIntent : "seller" }); showDone(ref, true); return; }
      step2Failed();
    }, function () { step2Failed(); }).then(function () { clearTimeout(t); busy(btn, false, label); });
  }
  function step2Failed() {
    var errBox = document.getElementById("e-step2");
    if (!errBox) return;
    errBox.textContent = "Could not send these details. Please try again, or skip and send them on WhatsApp.";
    errBox.hidden = false;
  }

  var skipBtn = document.getElementById("step2-skip");
  if (skipBtn) skipBtn.addEventListener("click", function () { if (pendingRef) showDone(pendingRef, false); });

  function sendSubmission(payload) {
    if (!window.fetch || !window.FormData) return Promise.resolve(false);
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 20000);
    var fd = new FormData();
    Object.keys(payload).forEach(function (k) {
      if (payload[k] !== undefined && payload[k] !== null) fd.append(k, String(payload[k]));
    });
    return fetch(FORM_ENDPOINT, {
      method: "POST",
      headers: { "Accept": "application/json" },
      body: fd,
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (res) {
      clearTimeout(timer);
      if (!res.ok) return false;
      return res.text().then(function (txt) {
        try {
          var data = JSON.parse(txt);
          return !!data && data.success === true;
        } catch (err) {
          return false;
        }
      });
    }, function (err) { clearTimeout(timer); throw err; });
  }

  var copyBtn = document.getElementById("copy-btn");
  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      var text = summaryEl.textContent;
      function done() { copyBtn.textContent = "Copied"; setTimeout(function () { copyBtn.textContent = "Copy summary"; }, 2200); }
      function fallback() {
        var ta = document.createElement("textarea");
        ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); done(); } catch (err) {}
        document.body.removeChild(ta);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
      else fallback();
    });
  }
  function resetForm() {
    var keepRole = role();
    form.reset();
    pendingRef = null;
    setClaim(null);
    setIntent(pendingIntent || "founding");
    setRole(keepRole);
    syncDoes();
    orgLoc.reset();
    if (step1) step1.hidden = false;
    if (step2) step2.hidden = true;
    if (roleSwitch) roleSwitch.hidden = false;
    var e2 = document.getElementById("e-step2");
    if (e2) e2.hidden = true;
  }
  var againBtn = document.getElementById("again-btn");
  if (againBtn) {
    againBtn.addEventListener("click", function () {
      resetForm();
      confirmBox.hidden = true; form.hidden = false;
    });
  }
  var editBtn = document.getElementById("edit-btn");
  if (editBtn) {
    editBtn.addEventListener("click", function () {
      confirmBox.hidden = true; form.hidden = false;
      var first = form.querySelector(role() === "member" ? "#m-name" : "#f-name");
      if (first) first.focus();
    });
  }

  /* WhatsApp CTA clicks (capture so the link is read before navigation) */
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest('.listing a[data-wa], .listing a[href^="https://wa.me/"], .dir-card a[data-wa]') : null;
    if (!a) return;
    var card = a.closest(".listing, .dir-card");
    var g = card ? cardData[card.getAttribute("data-card-id")] : null;
    if (!g || g.example) return;
    var plan = trackSelectedPlan(card, g);
    var params = trackGroup(g);
    params.package_name = plan ? String(plan.name || "") : "";
    params.package_price = plan ? String(plan.monthly || "") : "";
    params.view_mode = trackViewMode();
    track("whatsapp_click", params);
  }, true);

  /* Share a group card */
  document.addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest(".share-btn") : null;
    if (!btn) return;
    var g = cardData[btn.getAttribute("data-share")] || {};
    var shareParams = trackGroup(g); shareParams.view_mode = trackViewMode();
    track("group_share", shareParams);
    var url = !g.example && groupSlug(g) ? groupUrl(g) : (location.origin && location.origin !== "null" ? location.origin + location.pathname + "#groups" : "https://usepamoni.com/#groups");
    var title = g.example ? "Pamoni" : (g.name || "Pamoni");
    var text = g.example ? "Find verified savings and bulk-buying groups by city on Pamoni." : g.verified === false ? (g.slug === "victory" || g.isSeller ? "See the products from " + g.name + " on Pamoni." : "See the packages and prices for " + g.name + " on Pamoni.") : g.preview ? "See the packages, prices and past deliveries for " + g.name + " on Pamoni." : g.name + " is Verified on Pamoni. See packages, prices and past deliveries here.";
    var label = btn.querySelector("span");
    function feedback(msg) {
      if (!label) return;
      var prev = label.textContent;
      label.textContent = msg;
      setTimeout(function () { label.textContent = prev; }, 2200);
    }
    function copyLink() {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () { feedback("Link copied"); }, fallbackCopy);
      } else {
        fallbackCopy();
      }
    }
    function fallbackCopy() {
        var ta = document.createElement("textarea");
        ta.value = url; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); feedback("Link copied"); } catch (err) {}
        document.body.removeChild(ta);
    }
    if (navigator.share) {
      navigator.share({ title: title, text: text, url: url }).catch(function (err) {
        if (!err || err.name !== "AbortError") copyLink();
      });
    } else {
      copyLink();
    }
  });

  document.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-all-items]");
    if (!btn) return;
    var panel = btn.closest(".contents-panel");
    if (!panel) return;
    var open = btn.getAttribute("aria-expanded") !== "true";
    panel.querySelectorAll(".contents-list > li").forEach(function (li, n) { li.hidden = !open && n >= 4; });
    btn.setAttribute("aria-expanded", String(open));
    btn.textContent = open ? "Show fewer items" : "See all " + btn.getAttribute("data-all-items") + " items";
  });

  /* Package selector */
  document.addEventListener("click", function (e) {
    var btn = e.target.closest(".plan[data-plan]");
    if (!btn) return;
    var card = btn.closest(".listing");
    if (!card) return;
    var wasOn = btn.getAttribute("aria-pressed") === "true";
    card.querySelectorAll(".plan[data-plan]").forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
    if (!wasOn) btn.setAttribute("aria-pressed", "true");
    var id = card.getAttribute("data-card-id");
    var g = cardData[id];
    if (g && !g.example) {
      var tapped = groupPlans(g)[Number(btn.getAttribute("data-plan"))];
      var pkgParams = trackGroup(g); pkgParams.package_name = tapped ? String(tapped.name || "") : "";
      track("package_select", pkgParams);
    }
    var wa = card.querySelector("[data-wa]");
    if (g && wa) {
      var plan = !wasOn && groupPlans(g).length ? groupPlans(g)[Number(btn.getAttribute("data-plan"))] : null;
      wa.href = waLink(g.whatsapp) + "&text=" + encodeURIComponent(waMessage(g, plan));
    }
    var hint = card.querySelector(".plans-hint");
    if (hint) {
      var sel = !wasOn && g && groupPlans(g).length ? groupPlans(g)[Number(btn.getAttribute("data-plan"))] : null;
      var anyItems = g && groupPlans(g).some(function (p) { return Array.isArray(p.items) && p.items.length; });
      hint.textContent = sel ? ((sel.priceOnly || sel.displayName) ? "Package selected" : "Selected: " + sel.name) : planHint(g, anyItems);
    }
    card.querySelectorAll(".plan[data-plan]").forEach(function (b) {
      if (b.hasAttribute("aria-expanded")) b.setAttribute("aria-expanded", String(b.getAttribute("aria-pressed") === "true"));
    });
    if (g) renderContents(card, g, wasOn ? null : Number(btn.getAttribute("data-plan")));
    syncPlanViewLabels(card);
    if (!wasOn && btn.getAttribute("aria-expanded") === "true") revealPanel(card, Number(btn.getAttribute("data-plan")));
  });

  var plansResizeTimer = null;
  window.addEventListener("resize", function () {
    clearTimeout(plansResizeTimer);
    plansResizeTimer = setTimeout(function () {
      document.querySelectorAll(".listing[data-card-id]").forEach(function (card) { placeOpenPanel(card); });
    }, 120);
  });

  /* Lightbox */
  var lb = document.getElementById("lightbox");
  var lbImg = document.getElementById("lb-img");
  var lbCap = document.getElementById("lb-caption");
  var lbState = { photos: [], i: 0, opener: null };

  function lbShow(i) {
    var n = lbState.photos.length;
    lbState.i = (i + n) % n;
    var p = lbState.photos[lbState.i];
    lbImg.src = rootUrl(p.src);
    lbImg.alt = p.alt || p.caption || "";
    lbCap.textContent = (p.caption ? p.caption + " (" : "(") + (lbState.i + 1) + " of " + n + ")";
    if (!p.caption) lbCap.textContent = (lbState.i + 1) + " of " + n;
    var multi = n > 1;
    document.getElementById("lb-prev").hidden = !multi;
    document.getElementById("lb-next").hidden = !multi;
  }
  function lbOpen(cardId, i, opener) {
    var g = cardData[cardId];
    if (!g || !lb) return;
    lbState.photos = (g.photos || []).filter(function (p) { return p && p.src; });
    lbState.opener = opener;
    lbShow(i);
    lb.hidden = false;
    document.body.classList.add("lb-open");
    track("photo_open", trackGroup(g));
    document.getElementById("lb-close").focus();
  }
  function lbClose() {
    if (!lb || lb.hidden) return;
    lb.hidden = true;
    document.body.classList.remove("lb-open");
    if (lbState.opener) lbState.opener.focus({ preventScroll: true });
  }
  document.addEventListener("click", function (e) {
    var t = e.target.closest(".photo-thumb");
    if (t) lbOpen(t.getAttribute("data-card"), Number(t.getAttribute("data-photo")), t);
  });
  if (lb) {
    document.getElementById("lb-close").addEventListener("click", lbClose);
    document.getElementById("lb-prev").addEventListener("click", function () { lbShow(lbState.i - 1); });
    document.getElementById("lb-next").addEventListener("click", function () { lbShow(lbState.i + 1); });
    lb.addEventListener("click", function (e) { if (e.target === lb || e.target.classList.contains("lb-figure")) lbClose(); });
    document.addEventListener("keydown", function (e) {
      if (lb.hidden) return;
      if (e.key === "Escape") lbClose();
      else if (e.key === "ArrowLeft") lbShow(lbState.i - 1);
      else if (e.key === "ArrowRight") lbShow(lbState.i + 1);
      else if (e.key === "Tab") {
        var f = Array.prototype.filter.call(lb.querySelectorAll("button"), function (b) { return !b.hidden; });
        var idx = f.indexOf(document.activeElement);
        e.preventDefault();
        f[(idx + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus();
      }
    });
    var tx = null;
    lb.addEventListener("touchstart", function (e) { tx = e.changedTouches[0].clientX; }, { passive: true });
    lb.addEventListener("touchend", function (e) {
      if (tx == null) return;
      var dx = e.changedTouches[0].clientX - tx;
      if (Math.abs(dx) > 50 && lbState.photos.length > 1) lbShow(lbState.i + (dx < 0 ? 1 : -1));
      tx = null;
    }, { passive: true });
  }

  /* Broken group logo falls back to initials */
  document.addEventListener("error", function (e) {
    var img = e.target;
    if (img && img.classList && img.classList.contains("avatar")) {
      var card = img.closest(".listing");
      var g = card && cardData[card.getAttribute("data-card-id")];
      var span = document.createElement("span");
      span.className = "avatar avatar-mono";
      span.setAttribute("aria-hidden", "true");
      span.textContent = initials(g ? g.name : "");
      img.replaceWith(span);
    }
  }, true);

  /* Header shadow on scroll + active nav link */
  var header = document.getElementById("site-header");
  function onScroll() { if (header) header.classList.toggle("is-scrolled", window.scrollY > 8); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav-list a[href^="#"]'));
  if ("IntersectionObserver" in window && navLinks.length) {
    var map = {};
    navLinks.forEach(function (a) { var sec = document.querySelector(a.getAttribute("href")); if (sec) map[sec.id] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        navLinks.forEach(function (a) { a.classList.remove("is-active"); a.removeAttribute("aria-current"); });
        var a = map[en.target.id];
        if (a) { a.classList.add("is-active"); a.setAttribute("aria-current", "true"); }
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    Object.keys(map).forEach(function (k) { io.observe(document.getElementById(k)); });
  }
  /* "See all rules" on group pages */
  document.addEventListener("click", function (e) {
    var t = e.target.closest ? e.target.closest("[data-how-toggle]") : null;
    if (!t) return;
    var more = document.getElementById(t.getAttribute("aria-controls"));
    if (!more) return;
    var open = t.getAttribute("aria-expanded") === "true";
    t.setAttribute("aria-expanded", String(!open));
    more.querySelectorAll(".how-row-more").forEach(function (r) { r.hidden = open; });
    var txt = t.querySelector(".how-toggle-text");
    if (txt) txt.textContent = open ? "See all rules" : "Show fewer rules";
  });

  /* Sticky WhatsApp bar on phones: shows once the group info has scrolled past,
     hides again when the in-page WhatsApp and Share buttons are on screen or a sheet is open. */
  (function () {
    var mq = null;
    try { mq = window.matchMedia("(max-width: 767px)"); } catch (err) {}
    var siteHeaderEl = document.getElementById("site-header");
    var bar = document.createElement("div");
    bar.className = "wa-bar";
    bar.id = "wa-bar";
    bar.hidden = true;
    bar.innerHTML = '<div class="wa-bar-inner"></div>';
    document.body.appendChild(bar);
    var inner = bar.querySelector(".wa-bar-inner");
    var link = null, source = null, card = null, infoObs = null, ctaObs = null;
    var pastInfo = false, ctaSeen = false, shown = false;

    function overlayOpen() {
      var b = document.body.classList;
      if (b.contains("sheet-open") || b.contains("lb-open")) return true;
      return !!document.getElementById("pt-copybox");
    }
    function syncLink() {
      if (!link || !source) return;
      window.PamoniContact.scan(source);
      window.PamoniContact.scan(link);
      var href = source.getAttribute("data-contact-saved") || source.getAttribute("href");
      ["data-contact", "data-contact-text", "data-contact-kind"].forEach(function (k) {
        var v = source.getAttribute(k);
        if (v === null) { if (link.hasAttribute(k)) link.removeAttribute(k); }
        else if (link.getAttribute(k) !== v) link.setAttribute(k, v);
      });
      var current = link.getAttribute("data-contact-saved") || link.getAttribute("href");
      if (href && current !== href) link.setAttribute("href", href);
      var label = (source.textContent || "").trim() || "Message on WhatsApp";
      var texts = Array.prototype.filter.call(link.childNodes, function (n) { return n.nodeType === 3 && n.nodeValue.trim(); });
      if (texts.length) { if (texts[0].nodeValue.trim() !== label) texts[0].nodeValue = label; }
      else if (link.textContent.trim() !== label) link.appendChild(document.createTextNode(label));
      var al = source.getAttribute("aria-label");
      if (al) link.setAttribute("aria-label", al); else link.removeAttribute("aria-label");
    }
    function setShown(on) {
      if (on === shown) return;
      shown = on;
      if (on) {
        bar.hidden = false;
        bar.removeAttribute("aria-hidden");
        if (link) link.removeAttribute("tabindex");
        requestAnimationFrame(function () { requestAnimationFrame(function () { if (shown) bar.classList.add("is-shown"); }); });
      } else {
        bar.classList.remove("is-shown");
        bar.setAttribute("aria-hidden", "true");
        if (link) link.setAttribute("tabindex", "-1");
      }
      document.body.classList.toggle("wa-bar-on", on);
    }
    function update() {
      var small = !mq || mq.matches;
      var on = !!card && small && pastInfo && !ctaSeen && !overlayOpen();
      if (on) syncLink();
      setShown(on);
      if (!card) bar.hidden = true;
    }
    function setup() {
      if (infoObs) { infoObs.disconnect(); infoObs = null; }
      if (ctaObs) { ctaObs.disconnect(); ctaObs = null; }
      pastInfo = false; ctaSeen = false;
      card = null; source = null; link = null;
      inner.innerHTML = "";
      var single = document.body.classList.contains("single-group-mode");
      var c = single && holderEl ? holderEl.querySelector(".listing-detail") : null;
      var src = c ? c.querySelector(".action-row a.cta-btn[data-wa]") : null;
      if (!c || !src || !("IntersectionObserver" in window)) { update(); return; }
      card = c; source = src;
      var a = src.cloneNode(true);
      a.removeAttribute("data-wa");
      a.removeAttribute("id");
      a.setAttribute("data-wa-bar", "");
      a.className = "cta-btn wa-bar-btn";
      inner.appendChild(a);
      link = a;
      syncLink();
      var info = card.querySelector(".info-strip") || card.querySelector(".listing-id") || card;
      var headerH = siteHeaderEl ? Math.round(siteHeaderEl.getBoundingClientRect().height) : 0;
      infoObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          var rootTop = en.rootBounds ? en.rootBounds.top : 0;
          pastInfo = !en.isIntersecting && en.boundingClientRect.bottom <= rootTop + 1;
        });
        update();
      }, { rootMargin: "-" + headerH + "px 0px 0px 0px", threshold: 0 });
      infoObs.observe(info);
      var row = source.closest(".action-row") || source;
      ctaObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { ctaSeen = en.isIntersecting; });
        update();
      }, { threshold: 0 });
      ctaObs.observe(row);
      update();
    }
    if (holderEl && "MutationObserver" in window) {
      new MutationObserver(function () { setup(); }).observe(holderEl, { childList: true });
    }
    if ("MutationObserver" in window) {
      new MutationObserver(function () { update(); }).observe(document.body, { attributes: true, attributeFilter: ["class"], childList: true });
      /* The tracker script can rename the main button (for example "Join this group"), so keep the bar in step */
      if (holderEl) new MutationObserver(function () { syncLink(); }).observe(holderEl, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["href", "aria-label"] });
    }
    document.addEventListener("click", function (e) {
      if (e.target.closest && e.target.closest(".plan[data-plan], [data-hide-items]")) setTimeout(syncLink, 0);
    });
    /* Analytics: the bar counts as a WhatsApp click, marked as coming from the sticky bar */
    document.addEventListener("click", function (e) {
      var a = e.target.closest ? e.target.closest("a[data-wa-bar]") : null;
      if (!a || !card) return;
      var g = cardData[card.getAttribute("data-card-id")];
      if (!g || g.example) return;
      var plan = trackSelectedPlan(card, g);
      var params = trackGroup(g);
      params.package_name = plan ? String(plan.name || "") : "";
      params.package_price = plan ? String(plan.monthly || "") : "";
      params.view_mode = trackViewMode();
      params.placement = "sticky_bar";
      track("whatsapp_click", params);
    }, true);
    /* Keyboard users: if focus lands under the bar, scroll it into view above the bar */
    document.addEventListener("focusin", function (e) {
      if (!shown || bar.contains(e.target)) return;
      var t = e.target;
      setTimeout(function () {
        if (!shown || !t.getBoundingClientRect) return;
        var r = t.getBoundingClientRect();
        var barTop = bar.getBoundingClientRect().top;
        if (r.bottom > barTop - 8 && r.top < barTop + bar.offsetHeight) {
          var delta = r.bottom - (barTop - 12);
          try { window.scrollBy({ top: delta, left: 0, behavior: "instant" }); } catch (err) { window.scrollBy(0, delta); }
        }
      }, 0);
    });
    if (mq) { if (mq.addEventListener) mq.addEventListener("change", update); else if (mq.addListener) mq.addListener(update); }
    window.addEventListener("resize", function () { update(); });
    setup();
  })();


  /* Rotating hero words: "Find [fresh food | trusted sellers | food groups | market runners] near you".
     Each word shows for about 2.5 seconds, the list plays twice, then it stops on "fresh food".
     Reduced motion keeps the static first word.
     The timer only runs while the page is visible and the headline is on screen, so locking the
     phone, switching tabs or scrolling away never uses up the rotation unseen. After any pause it
     waits a fresh 2.5 seconds before the next word. */
  (function rotateHeadline() {
    var track = document.getElementById("rot-track");
    if (!track || PAGE_GROUP) return;
    var reduce = false;
    try { reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
    if (reduce) return;
    var steps = track.children.length - 1;
    var at = 0;
    var timer = null;
    var pageVisible = !document.hidden;
    var inView = true;
    function stop() {
      if (timer !== null) { window.clearTimeout(timer); timer = null; }
    }
    function arm() {
      if (timer !== null || at >= steps || !pageVisible || !inView) return;
      timer = window.setTimeout(tick, 2500);
    }
    function tick() {
      timer = null;
      if (at >= steps) return;
      if (document.hidden) pageVisible = false;
      if (!pageVisible || !inView) return;
      at++;
      track.style.transform = "translateY(-" + (at * 100 / (steps + 1)) + "%)";
      arm();
    }
    function show() {
      var wasPaused = !pageVisible;
      pageVisible = !document.hidden;
      if (wasPaused) stop();
      arm();
    }
    function hide() { pageVisible = false; stop(); }
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) hide(); else show();
    });
    window.addEventListener("pagehide", hide);
    window.addEventListener("pageshow", show);
    if ("IntersectionObserver" in window) {
      try {
        new IntersectionObserver(function (entries) {
          var last = entries[entries.length - 1];
          inView = last.isIntersecting !== undefined ? last.isIntersecting : last.intersectionRatio > 0;
          if (inView) arm(); else stop();
        }, { threshold: 0 }).observe(track.parentNode || track);
      } catch (e) { inView = true; }
    }
    arm();
  })();

  /* Home page prices block: shown only when a city has current prices. Never shows sample prices. */
  (function homePrices() {
    var sec = document.getElementById("prices");
    var P = window.PAMONI_PRICES;
    if (!sec || !P || !window.PamoniPrices) return;
    var cities = window.PamoniPrices.citiesWithPrices(P);
    if (!cities.length) return;
    var pick = cities.filter(function (c) { return c.slug === "lagos"; })[0] || cities[0];
    var rows = window.PamoniPrices.rangeRows(P, pick.slug).slice(0, 6);
    document.getElementById("prices-title").textContent = "This week's food prices in " + pick.name;
    document.getElementById("prices-updated").textContent = "Updated " + window.PamoniPrices.niceDate(pick.latest);
    document.getElementById("prices-all").setAttribute("href", ROOT + "prices/" + pick.slug + "/");
    document.getElementById("price-cities").innerHTML = cities.map(function (c) {
      return '<a class="price-city" href="' + ROOT + 'prices/' + esc(c.slug) + '/">' + esc(c.name) + '</a>';
    }).join("");
    document.getElementById("prices-short").innerHTML = rows.map(function (r) { return window.PamoniPrices.rangeHTML(r, ROOT); }).join("");
    sec.hidden = false;
  })();

})();


/* Trust tabs (mobile) */
(function () {
  var list = document.querySelector(".trust-tabs");
  if (!list) return;
  var tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
  var grid = document.querySelector("#trust .trust-grid");
  function select(i, focus) {
    tabs.forEach(function (t, j) {
      var on = i === j;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
    });
    grid.setAttribute("data-active", tabs[i].id === "trust-tab-pay" ? "pay" : "list");
    if (focus) tabs[i].focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { select(i, false); });
    t.addEventListener("keydown", function (e) {
      var k = e.key, n = null;
      if (k === "ArrowRight" || k === "ArrowDown") n = (i + 1) % tabs.length;
      else if (k === "ArrowLeft" || k === "ArrowUp") n = (i - 1 + tabs.length) % tabs.length;
      else if (k === "Home") n = 0;
      else if (k === "End") n = tabs.length - 1;
      if (n !== null) { e.preventDefault(); select(n, true); }
    });
  });
})();

/* Find me a seller or group (members) and What Verified means sheets */
(function () {
  var FORM_URL = "https://api.web3forms.com/submit";
  var KEY = "65df9c75-1080-4b23-8cbc-e96f34219c7c";
  function trackEvent(name, params) { if (typeof window.gtag === "function") { window.gtag("event", name, params || {}); } }
  function escHtml(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function ngPhoneOk(v) {
    var d = String(v || "").replace(/[\s\-().]/g, "");
    if (d.charAt(0) === "+") d = d.slice(1);
    return /^234[789]\d{9}$/.test(d) || /^0[789]\d{9}$/.test(d);
  }
  function valOf(id) { var el = document.getElementById(id); return el ? String(el.value || "").trim() : ""; }
  function setFieldErr(inputId, errId, msg) {
    var input = document.getElementById(inputId), err = document.getElementById(errId);
    if (!input || !err) return;
    if (msg) { input.setAttribute("aria-invalid", "true"); err.textContent = msg; err.hidden = false; }
    else { input.removeAttribute("aria-invalid"); err.hidden = true; err.textContent = ""; }
  }
  var scrollY = 0;
  function lock() { scrollY = window.scrollY || window.pageYOffset || 0; document.body.classList.add("sheet-open"); }
  function unlock() { document.body.classList.remove("sheet-open"); window.scrollTo(0, scrollY); }

  function makeSheet(rootId, closeAttr) {
    var root = document.getElementById(rootId);
    if (!root) return null;
    var panel = root.querySelector(".sheet");
    var st = { opener: null, open: false };
    function focusables() {
      return Array.prototype.slice.call(panel.querySelectorAll('button, input, textarea, select, a[href]'))
        .filter(function (el) { return !el.disabled && el.tabIndex !== -1 && el.offsetParent !== null; });
    }
    function close() {
      if (!st.open) return;
      st.open = false;
      root.hidden = true;
      unlock();
      var opener = st.opener;
      if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
    }
    function open(opener, focusEl) {
      st.opener = opener || null;
      st.open = true;
      panel.style.transform = "";
      root.hidden = false;
      lock();
      window.setTimeout(function () {
        var touch = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
        (touch || !focusEl ? panel : focusEl).focus({ preventScroll: true });
      }, 30);
    }
    function isClose(target) {
      var n = target;
      if (n && n.nodeType === 3) n = n.parentNode;
      while (n && n !== root) {
        if (n.getAttribute && n.hasAttribute(closeAttr)) return true;
        n = n.parentNode;
      }
      return false;
    }
    root.addEventListener("click", function (e) { if (isClose(e.target)) close(); });
    var drag = { on: false, y0: 0, dy: 0 };
    panel.addEventListener("touchstart", function (e) {
      if (!e.touches || e.touches.length !== 1 || window.innerWidth >= 640) return;
      var t = e.target;
      if (!(t.closest && t.closest("[data-sheet-drag], .sheet-head")) || (t.closest && t.closest(".sheet-close"))) return;
      drag.on = true; drag.y0 = e.touches[0].clientY; drag.dy = 0;
      panel.style.transition = "none";
    }, { passive: true });
    panel.addEventListener("touchmove", function (e) {
      if (!drag.on) return;
      drag.dy = Math.max(0, e.touches[0].clientY - drag.y0);
      panel.style.transform = "translateY(" + drag.dy + "px)";
    }, { passive: true });
    function endDrag() {
      if (!drag.on) return;
      drag.on = false;
      panel.style.transition = "";
      panel.style.transform = "";
      if (drag.dy > 80) close();
    }
    panel.addEventListener("touchend", endDrag, { passive: true });
    panel.addEventListener("touchcancel", endDrag, { passive: true });
    document.addEventListener("keydown", function (e) {
      if (!st.open) return;
      if (e.key === "Escape") { e.preventDefault(); close(); return; }
      if (e.key !== "Tab") return;
      var f = focusables();
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    return { root: root, panel: panel, open: open, close: close, isOpen: function () { return st.open; } };
  }

  /* Verified sheet */
  var vs = makeSheet("verify-sheet", "data-verify-close");
  document.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("[data-verify-open]") : null;
    if (!b || !vs) return;
    e.preventDefault();
    e.stopPropagation();
    vs.open(b, null);
    trackEvent("verified_info_open", {});
  });

  /* Find me a seller or group sheet */
  var fs = makeSheet("find-sheet", "data-find-close");
  var findForm = document.getElementById("find-form");
  var FIND_FIELDS = [["find-cat", "e-find-cat"], ["find-state", "e-find-state"], ["find-budget", "e-find-budget"], ["find-name", "e-find-name"], ["find-phone", "e-find-phone"]];
  var sending = false;

  function resetFind() {
    if (!findForm) return;
    findForm.reset();
    FIND_FIELDS.forEach(function (p) { setFieldErr(p[0], p[1], ""); });
    document.getElementById("find-send-error").hidden = true;
    var btn = document.getElementById("find-submit");
    btn.disabled = false;
    btn.textContent = "Send my request";
    findForm.hidden = false;
    document.getElementById("find-done").hidden = true;
    document.getElementById("find-foot-form").hidden = false;
    document.getElementById("find-foot-done").hidden = true;
  }

  function prefillFromPage(cat) {
    var catSel = document.getElementById("find-cat");
    var FIND_MAP = {
      "Fresh produce sellers": "Fresh produce or market runner", "Market runners": "Fresh produce or market runner", "Farm direct": "Fresh produce or market runner",
      "Foodstuff savings": "Foodstuff savings group", "Bulk buying": "Bulk foodstuff or grains", "Food marts and wholesalers": "Bulk foodstuff or grains",
      "Meat and protein shares": "Meat or fish seller", "Festive hampers and packages": "Festive hamper", "Soup and kitchen prep": "Other"
    };
    if (cat && catSel) {
      var want = FIND_MAP[cat] || cat;
      for (var i = 0; i < catSel.options.length; i++) { if (catSel.options[i].value === want) catSel.value = want; }
    }
    var stSel = document.getElementById("find-state");
    var pressed = document.querySelector('#city-filters-wrap .chip[aria-pressed="true"], #city-filters .chip[aria-pressed="true"]');
    var loc = pressed ? pressed.getAttribute("data-city") : "";
    if (stSel && loc && loc !== "All") {
      for (var j = 0; j < stSel.options.length; j++) { if (stSel.options[j].value === loc) stSel.value = loc; }
    }
  }

  function openFind(opener, cat, source) {
    if (!fs) return;
    var claim = document.getElementById("claim-sheet");
    if (claim && !claim.hidden) return;
    resetFind();
    prefillFromPage(cat);
    fs.open(opener, document.getElementById("find-cat"));
    trackEvent("member_request_start", { source: source || "link" });
  }

  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("[data-find-open]") : null;
    if (!a) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
    e.preventDefault();
    openFind(a, a.getAttribute("data-find-open") || "", a.closest(".empty") ? "empty_state" : (a.closest(".hero") ? "hero" : "groups"));
  });

  function stripFindParam() {
    try {
      var q = new URLSearchParams(location.search);
      if (!q.has("find") || !window.history || !history.replaceState) return;
      q.delete("find");
      var qs = q.toString();
      history.replaceState(history.state, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
    } catch (err) {}
  }
  window.setTimeout(function () {
    try {
      var q = new URLSearchParams(location.search);
      if (q.has("find") || location.hash === "#find-group") {
        var cat = q.get("find");
        openFind(null, cat && cat !== "1" ? cat : "", "url");
        stripFindParam();
      }
    } catch (err) {}
  }, 0);

  if (findForm) {
    FIND_FIELDS.forEach(function (p) {
      var el = document.getElementById(p[0]);
      if (!el) return;
      el.addEventListener(el.tagName === "SELECT" ? "change" : "input", function () {
        if (el.getAttribute("aria-invalid") === "true" && String(el.value || "").trim()) setFieldErr(p[0], p[1], "");
      });
    });

    findForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (sending) return;
      var cat = valOf("find-cat"), state = valOf("find-state"), area = valOf("find-area"), budget = valOf("find-budget");
      var name = valOf("find-name"), phone = valOf("find-phone"), note = valOf("find-note");
      var firstBad = null;
      function check(inputId, errId, msg, ok) { setFieldErr(inputId, errId, ok ? "" : msg); if (!ok && !firstBad) firstBad = document.getElementById(inputId); }
      check("find-cat", "e-find-cat", "Choose what you are looking for.", !!cat);
      check("find-state", "e-find-state", "Choose your state.", !!state);
      check("find-name", "e-find-name", "Enter your first name.", name.length >= 2);
      check("find-phone", "e-find-phone", "Enter a valid WhatsApp number, like 0803 000 0000.", ngPhoneOk(phone));
      if (firstBad) { firstBad.focus({ preventScroll: true }); firstBad.scrollIntoView({ block: "center" }); return; }

      var isBot = !window.PamoniForms && valOf("find-honey").length > 0;
      var payload = {
        access_key: KEY,
        subject: "Find me a seller or group: " + cat + ", " + state,
        from_name: "Pamoni Website",
        request_type: "Find me a seller or group",
        category: cat,
        state: state,
        area_or_city: area || "Not given",
        monthly_budget: budget || "Not given",
        first_name: name,
        whatsapp: phone,
        note: note || "Not given"
      };
      if (isBot) payload.botcheck = true;
      payload["Submitted at"] = new Date().toLocaleString("en-NG", { timeZone: "Africa/Lagos", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) + " WAT";
      var btn = document.getElementById("find-submit");
      var errBox = document.getElementById("find-send-error");
      errBox.hidden = true;
      sending = true;
      btn.disabled = true;
      btn.textContent = "Sending...";

      function finish(ok) {
        sending = false;
        btn.disabled = false;
        btn.textContent = "Send my request";
        if (!ok) { errBox.hidden = false; errBox.scrollIntoView({ block: "nearest" }); return; }
        if (!isBot) trackEvent("member_request", { category: cat, state: state, budget: budget });
        document.getElementById("find-done-copy").textContent = "Thanks, " + name + ". We will match you with Verified Organizers near you and message you on WhatsApp within 48 hours.";
        var rows = [["Looking for", cat], ["State", state]];
        if (area) rows.push(["Area or city", area]);
        if (budget) rows.push(["Budget", budget]);
        rows.push(["WhatsApp", phone]);
        if (note) rows.push(["Note", note]);
        document.getElementById("find-summary").innerHTML = rows.map(function (r) { return "<dt>" + escHtml(r[0]) + "</dt><dd>" + escHtml(r[1]) + "</dd>"; }).join("");
        findForm.hidden = true;
        document.getElementById("find-foot-form").hidden = true;
        document.getElementById("find-foot-done").hidden = false;
        var done = document.getElementById("find-done");
        done.hidden = false;
        fs.panel.querySelector(".sheet-scroll").scrollTop = 0;
        done.focus({ preventScroll: true });
      }
      if (isBot) { finish(true); return; }
      var ctrl = typeof AbortController === "function" ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 15000) : null;
      fetch(FORM_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(payload),
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) { return res.ok && data && data.success === true; });
      }).then(function (ok) { clearTimeout(timer); finish(ok); }, function () { clearTimeout(timer); finish(false); });
    });
  }
})();

/* Festive announcement bar: the head script already chose the message; here we expose it, wire close and the click event */
(function () {
  var bar = document.getElementById("festive-bar");
  if (!bar) return;
  var root = document.documentElement;
  function variant() { return root.classList.contains("festive-ny") ? "new_year" : root.classList.contains("festive-xmas") ? "christmas" : ""; }
  if (variant()) bar.hidden = false;
  var close = bar.querySelector(".festive-close");
  if (close) close.addEventListener("click", function () {
    try { sessionStorage.setItem("pamoni_festive_closed", "1"); } catch (e) {}
    bar.hidden = true;
    root.classList.remove("festive-xmas", "festive-ny");
    var brand = document.querySelector(".site-header .brand");
    if (brand) brand.focus({ preventScroll: true });
  });
  var link = bar.querySelector(".festive-link");
  if (link) link.addEventListener("click", function () {
    if (typeof window.gtag === "function") window.gtag("event", "festive_banner_click", { banner_variant: variant() });
  });
})();
