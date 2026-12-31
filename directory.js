(function () {
  "use strict";
  var D = window.PamoniDirectory = {};
  var thumbs = {
    "assets/groups/chilee-storeroom.jpg": "assets/directory/chilee.webp",
    "assets/mimi/mimi-haul-1.jpg": "assets/directory/mimi.webp",
    "assets/groups/rewagold-sharing-1.jpg": "assets/directory/rewagold.webp",
    "assets/groups/victory-stockfish-heads-tied.jpg": "assets/directory/victory.webp"
  };
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  D.esc = esc;
  D.states = ["Abia","Adamawa","Akwa Ibom","Anambra","Bauchi","Bayelsa","Benue","Borno","Cross River","Delta","Ebonyi","Edo","Ekiti","Enugu","FCT","Gombe","Imo","Jigawa","Kaduna","Kano","Katsina","Kebbi","Kogi","Kwara","Lagos","Nasarawa","Niger","Ogun","Ondo","Osun","Oyo","Plateau","Rivers","Sokoto","Taraba","Yobe","Zamfara"];
  D.live = function (list) {
    return (Array.isArray(list) ? list : []).filter(function (g) { return g && g.name && !g.preview && !g.example; });
  };
  D.slug = function (g) {
    return String(g.slug || g.name || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  };
  D.locations = function (g) {
    if (g.country && g.country !== "Nigeria") return [String(g.city || g.region || "")].filter(Boolean);
    var out = [];
    if (g.state) out.push(String(g.state));
    (g.states || []).forEach(function (s) { if (s && out.indexOf(String(s)) === -1) out.push(String(s)); });
    if (!out.length && g.city) out.push(String(g.city));
    return out;
  };
  D.inState = function (g, state) {
    if (!state || state === "All") return true;
    if (state === "Nationwide") return g.coverage === "Nationwide";
    return D.locations(g).some(function (s) { return s.toLowerCase() === String(state).toLowerCase(); });
  };
  D.photo = function (g) {
    var list = (g.photos || []).filter(function (p) {
      return p && p.src && !p.flyer && !/flyer/i.test(String(p.src));
    });
    if (g.slug === "victory") {
      var preferred = list.filter(function (p) { return p.src === "assets/groups/victory-stockfish-heads-tied.jpg"; })[0];
      if (preferred) return preferred.src;
    }
    return list.length ? list[0].src : "";
  };
  function time(g) {
    var t = Date.parse(g.updatedAt || g.updated || "");
    return isNaN(t) ? 0 : t;
  }
  function founding(g) { return /^Founding\b/i.test(String(g.tag || "")); }
  /* Matching state, verified, real photos, newest update, founding.
     Listings without a real photo always come after photographed listings in the same location group. */
  D.rank = function (list, state) {
    return D.live(list).map(function (g, i) { return { g: g, i: i }; }).sort(function (a, b) {
      var x = a.g, y = b.g;
      if (state && state !== "All") {
        var match = Number(D.inState(y, state)) - Number(D.inState(x, state));
        if (match) return match;
      }
      var photos = Number(!!D.photo(y)) - Number(!!D.photo(x));
      if (photos) return photos;
      var verified = Number(y.verified !== false) - Number(x.verified !== false);
      if (verified) return verified;
      var updated = time(y) - time(x);
      if (updated) return updated;
      var found = Number(founding(y)) - Number(founding(x));
      if (found) return found;
      return a.i - b.i;
    }).map(function (e) { return e.g; });
  };
  D.category = function (g) {
    var c = String(g.category || "").trim();
    return (window.PAMONI_CATEGORY_ALIASES || g._aliases || {})[c] || c;
  };
  function norm(s) {
    var t = String(s == null ? "" : s).toLowerCase();
    if (t.normalize) t = t.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return t;
  }
  function plans(g) { return g.plans || g.packages || g.services || []; }
  D.search = function (g, q) {
    var words = norm(q).trim().split(/\s+/).filter(Boolean);
    if (!words.length) return true;
    var parts = [g.name];
    plans(g).forEach(function (p) {
      if (!p) return;
      parts.push(p.name, p.displayName);
      (p.items || []).forEach(function (it) { parts.push(it); });
    });
    var hay = norm(parts.filter(Boolean).join(" "));
    return words.every(function (w) { return hay.indexOf(w) !== -1; });
  };
  function price(g) {
    var best = null, min = Infinity;
    plans(g).forEach(function (p) {
      if (!p) return;
      var raw = p.monthly || p.price;
      if (raw == null || raw === "") return;
      var n = parseFloat(String(raw).replace(/[^\d.]/g, ""));
      if (!isNaN(n) && n < min) { min = n; best = { raw: raw, p: p }; }
    });
    if (!best) return "";
    var u = best.p.unit != null ? String(best.p.unit) : (g.priceUnit != null ? String(g.priceUnit) : ((D.category(g) === "Foodstuff savings" || !g.category) ? "monthly" : ""));
    var fullUnits = { "/mo": "monthly", "/month": "monthly", "mo": "monthly", "/wk": "weekly", "/week": "weekly", "wk": "weekly", "/day": "daily", "/d": "daily" };
    if (Object.prototype.hasOwnProperty.call(fullUnits, u.trim().toLowerCase())) u = fullUnits[u.trim().toLowerCase()];
    var amount = /^[\d.,\s]+$/.test(String(best.raw)) ? "₦" + Number(String(best.raw).replace(/,/g, "")).toLocaleString("en-NG") : String(best.raw);
    return "From " + amount + (u ? (u.charAt(0) === "/" ? u : " " + u) : "");
  };
  function place(g) {
    var city = String(g.city || "").trim(), st = String(g.state || (g.states && g.states[0]) || "").trim();
    if (city && st && city.toLowerCase() !== st.toLowerCase()) return city + ", " + st;
    return city || st || String(g.location || "");
  }
  function initials(g) {
    if (g.initials) return String(g.initials);
    var w = String(g.name).replace(/[^\w\s]/g, " ").trim().split(/\s+/);
    return (w.length > 1 ? w[0].charAt(0) + w[1].charAt(0) : w[0].slice(0, 2)).toUpperCase();
  }
  D.row = function (g, root) {
    /* Flyer crops are used only as list thumbnails, so ranking still prefers real delivery photos. */
    var flyerThumbs = { "vee-foodstuffs": "assets/directory/vee.webp", "rukkies": "assets/directory/rukkies.webp" };
    var src = D.photo(g) || flyerThumbs[D.slug(g)] || "";
    var ini = esc(initials(g));
    var image = src
      ? '<img src="' + esc(root + (thumbs[src] || src)) + '" alt="" width="64" height="64" loading="lazy" decoding="async" data-initials="' + ini + '">'
      : '<span aria-hidden="true">' + ini + '</span>';
    var verified = g.verified !== false;
    var tag = verified ? '<span class="pl-tag pl-verified"><svg class="verified-seal" viewBox="0 0 24 24" aria-hidden="true"><path class="seal-shape" d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/><path class="seal-check" d="m9 12 2 2 4-4"/></svg>Verified</span>'
      : (g.tag ? '<span class="pl-tag pl-founding">' + esc(g.tag) + '</span>' : "");
    var p = price(g);
    return '<li class="pl-item"><a class="pl-row' + (p ? '' : ' pl-no-price') + '" data-group="' + esc(D.slug(g)) + '" href="' + esc(root + encodeURIComponent(D.slug(g))) + '">' +
      '<span class="pl-thumb">' + image + '</span>' +
      '<span class="pl-main"><span class="pl-name">' + esc(g.name) + '</span>' +
      '<span class="pl-place">' + esc(place(g)) + '</span>' +
      '<span class="pl-type">' + esc(D.category(g) || (g.isSeller ? "Seller" : "Group")) + '</span></span>' +
      '<span class="pl-side">' + (p ? '<span class="pl-price">' + esc(p) + '</span>' : '<span></span>') + tag + '</span>' +
      '<span class="pl-price-mobile">' + (p ? esc(p) : "") + '</span>' +
      '</a></li>';
  };
  D.list = function (list, root) {
    return '<ul class="pl-list">' + list.map(function (g) { return D.row(g, root); }).join("") + '</ul>';
  };
  document.addEventListener("error", function (e) {
    var im = e.target;
    if (!im || !im.matches || !im.matches(".pl-thumb img")) return;
    var s = document.createElement("span");
    s.setAttribute("aria-hidden", "true");
    s.textContent = im.getAttribute("data-initials") || "";
    im.replaceWith(s);
  }, true);
})();
