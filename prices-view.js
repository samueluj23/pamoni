/* Pamoni prices: shared helpers for the home page block and the price pages.
   Reads window.PAMONI_PRICES (data/prices.js). Shows nothing that is not in the data. */
(function () {
  "use strict";
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var WA_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.876 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.693.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413"/></svg>';

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function num(v) {
    if (v == null || v === "") return null;
    var n = Number(String(v).replace(/[^\d.]/g, ""));
    return isFinite(n) && n > 0 ? n : null;
  }
  function naira(n) { return "\u20A6" + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function dayNumber(d) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(d || ""));
    if (!m) return null;
    return Math.floor(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5);
  }
  function todayNumber() {
    /* Today in Lagos time */
    var now = new Date(Date.now() + 3600e3);
    return Math.floor(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) / 864e5);
  }
  function niceDate(d) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(d || ""));
    if (!m) return "";
    return (+m[3]) + " " + MONTHS[+m[2] - 1] + " " + m[1];
  }
  function decodeContact(v) {
    v = String(v == null ? "" : v);
    if (v.indexOf("enc:") !== 0) return v;
    try { return atob(v.slice(4)).split("").reverse().join(""); } catch (e) { return ""; }
  }
  function waNumber(num) {
    num = decodeContact(num);
    var d = String(num || "").replace(/\D/g, "");
    if (d.charAt(0) === "0") d = "234" + d.slice(1);
    return d;
  }
  function priceText(r) {
    var lo = num(r.low), hi = num(r.high);
    if (lo == null && hi == null) return "";
    if (lo == null) lo = hi;
    if (hi == null) hi = lo;
    if (hi < lo) { var t = lo; lo = hi; hi = t; }
    return lo === hi ? naira(lo) : naira(lo) + " to " + naira(hi);
  }

  /* Current rows for one city: valid, not older than staleDays, newest per item + unit + seller */
  function cityRows(P, slug, today) {
    var stale = Number(P.staleDays) > 0 ? Number(P.staleDays) : 7;
    var now = today == null ? todayNumber() : today;
    var best = {};
    (Array.isArray(P.prices) ? P.prices : []).forEach(function (r) {
      if (!r || String(r.city || "").trim().toLowerCase() !== slug) return;
      if (!String(r.item || "").trim() || !priceText(r)) return;
      var dn = dayNumber(r.date);
      if (dn == null || now - dn > stale || dn - now > 1) return;
      var key = [r.item, r.unit || "", r.seller || ""].map(function (x) { return String(x).trim().toLowerCase(); }).join("|");
      if (!best[key] || dn > best[key]._day) best[key] = Object.assign({}, r, { _day: dn });
    });
    return Object.keys(best).map(function (k) { return best[k]; }).sort(function (a, b) {
      return String(a.item).localeCompare(String(b.item)) || String(a.unit || "").localeCompare(String(b.unit || "")) || String(a.seller || "").localeCompare(String(b.seller || ""));
    });
  }
  function sellersOf(rows) {
    var seen = {};
    rows.forEach(function (r) { var s = String(r.seller || "").trim().toLowerCase(); if (s) seen[s] = true; });
    return Object.keys(seen).length;
  }
  function latestOf(rows) {
    var best = "";
    rows.forEach(function (r) { if (String(r.date) > best) best = String(r.date); });
    return best;
  }
  function citiesWithPrices(P, today) {
    return (P.cities || []).map(function (c) {
      var rows = cityRows(P, c.slug, today);
      return { slug: c.slug, name: c.name, rows: rows, sellers: sellersOf(rows), latest: latestOf(rows) };
    }).filter(function (c) { return c.rows.length; });
  }
  function cityIndexable(P, slug, today) {
    var rows = cityRows(P, slug, today);
    return rows.length > 0 && sellersOf(rows) >= (Number(P.minSellersToIndex) || 3);
  }

  function rowHTML(r, root) {
    var seller = String(r.seller || "").trim();
    var wa = waNumber(r.whatsapp);
    var sellerHTML = "";
    if (seller && wa) {
      var text = "Hi " + seller + ", I saw your " + String(r.item).trim() + " price on Pamoni.";
      sellerHTML = '<a href="https://wa.me/' + wa + '?text=' + encodeURIComponent(text) + '" target="_blank" rel="noopener" data-price-wa="' + esc(seller) + '">' + WA_ICON.replace("<svg ", '<svg style="width:16px;height:16px;fill:currentColor" ') + esc(seller) + ' on WhatsApp</a>';
    } else if (seller && r.sellerSlug) {
      sellerHTML = '<a href="' + esc(root + String(r.sellerSlug) + "/") + '">' + esc(seller) + '</a>';
    } else if (seller) {
      sellerHTML = '<span>' + esc(seller) + '</span>';
    }
    return '<li class="price-row">' +
      '<div class="price-item">' + esc(r.item) + (r.unit ? '<span class="price-unit">per ' + esc(r.unit) + '</span>' : '') + '</div>' +
      '<div class="price-amount">' + esc(priceText(r)) + '</div>' +
      '<div class="price-seller">' + sellerHTML + (r.market ? '<span class="price-market">' + esc(r.market) + '</span>' : '') + '</div>' +
      '<div class="price-when">Updated ' + esc(niceDate(r.date)) + '</div>' +
      '</li>';
  }


  /* Weekly ranges: one row per item and unit in a city.
     This week = reports dated in the last 7 days. Last week = reports dated 8 to 14 days ago.
     Range = lowest to highest reported price. Trend compares the middle (median) price of the two weeks. */
  function median(list) {
    var a = list.slice().sort(function (x, y) { return x - y; });
    var m = Math.floor(a.length / 2);
    return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
  }
  function validReports(P, slug) {
    var now = todayNumber();
    return (Array.isArray(P.prices) ? P.prices : []).filter(function (r) {
      if (!r || String(r.city || "").trim().toLowerCase() !== slug) return false;
      if (!String(r.item || "").trim() || !priceText(r)) return false;
      var dn = dayNumber(r.date);
      return dn != null && dn - now <= 1;
    }).map(function (r) { return Object.assign({}, r, { _day: dayNumber(r.date) }); });
  }
  function bounds(r) {
    var lo = num(r.low), hi = num(r.high);
    if (lo == null) lo = hi;
    if (hi == null) hi = lo;
    if (hi < lo) { var t = lo; lo = hi; hi = t; }
    return { lo: lo, hi: hi, mid: (lo + hi) / 2 };
  }
  function keyOf(r) {
    return [r.item, r.unit || ""].map(function (x) { return String(x).trim().toLowerCase().replace(/\s+/g, " "); }).join("|");
  }
  function rangeRows(P, slug, today) {
    var now = today == null ? todayNumber() : today;
    var stale = Number(P.staleDays) > 0 ? Number(P.staleDays) : 7;
    var all = validReports(P, slug);
    var groups = {}, order = [];
    all.forEach(function (r) {
      var age = now - r._day;
      if (age > stale) return;
      var k = keyOf(r);
      if (!groups[k]) { groups[k] = { item: String(r.item).trim(), unit: String(r.unit || "").trim(), rows: [], prev: [] }; order.push(k); }
      groups[k].rows.push(r);
    });
    all.forEach(function (r) {
      var age = now - r._day;
      var k = keyOf(r);
      if (groups[k] && age > stale && age <= stale * 2) groups[k].prev.push(r);
    });
    return order.map(function (k) {
      var g = groups[k];
      var lo = Infinity, hi = 0, latest = "", markets = [], sources = [], seenS = {};
      g.rows.forEach(function (r) {
        var b = bounds(r);
        if (b.lo < lo) lo = b.lo;
        if (b.hi > hi) hi = b.hi;
        if (String(r.date) > latest) latest = String(r.date);
        var mk = String(r.market || "").trim();
        if (mk && markets.indexOf(mk) === -1) markets.push(mk);
        var s = String(r.seller || "").trim();
        if (s && !seenS[s.toLowerCase()]) { seenS[s.toLowerCase()] = true; sources.push({ name: s, slug: String(r.sellerSlug || "").trim(), flyer: String(r.source || "").trim().toLowerCase() === "flyer" }); }
      });
      var trend = null, change = null;
      if (g.prev.length) {
        var cur = median(g.rows.map(function (r) { return bounds(r).mid; }));
        var old = median(g.prev.map(function (r) { return bounds(r).mid; }));
        if (old > 0) {
          change = Math.round(((cur - old) / old) * 100);
          trend = change > 0 ? "up" : change < 0 ? "down" : "same";
        }
      }
      return { item: g.item, unit: g.unit, low: lo, high: hi, reports: g.rows.length, latest: latest, markets: markets, sources: sources, trend: trend, change: change };
    }).sort(function (a, b) { return a.item.localeCompare(b.item) || a.unit.localeCompare(b.unit); });
  }
  function rangeText(g) { return g.low === g.high ? naira(g.low) : naira(g.low) + " to " + naira(g.high); }
  function trendHTML(g) {
    if (!g.trend) return "";
    var pct = Math.abs(g.change) + "%";
    var label = g.trend === "up" ? "Up " + pct + " from last week" : g.trend === "down" ? "Down " + pct + " from last week" : "Same as last week";
    var arrow = g.trend === "up"
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5"/><path d="m5 12 7-7 7 7"/></svg>'
      : g.trend === "down"
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14"/><path d="m19 12-7 7-7-7"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';
    return '<span class="price-trend price-trend-' + g.trend + '">' + arrow + '<span>' + esc(label) + '</span></span>';
  }
  function sourceHTML(src, root) {
    var name = esc(src.name);
    if (src.slug && /^[a-z0-9-]+$/.test(src.slug)) return '<a href="' + esc(root + src.slug + '/') + '">' + name + "</a>";
    return "<span>" + name + "</span>";
  }
  function rangeHTML(g, root) {
    var meta = [g.reports + (g.reports === 1 ? " report" : " reports"), "Updated " + niceDate(g.latest)];
    if (g.markets.length) meta.push(g.markets.slice(0, 3).join(", "));
    var src = "";
    if (g.sources.length) {
      src = '<p class="price-source">' + (g.sources.length === 1 ? "Price source: " : "Price sources: ") +
        g.sources.map(function (s) { return sourceHTML(s, root) + (s.flyer ? " (from their flyer)" : ""); }).join(", ") + "</p>";
    }
    return '<li class="price-row price-range">' +
      '<div class="price-item">' + esc(g.item) + (g.unit ? '<span class="price-unit">per ' + esc(g.unit) + "</span>" : "") + "</div>" +
      '<div class="price-amount">' + esc(rangeText(g)) + "</div>" +
      '<div class="price-meta">' + esc(meta.join(", ")) + (trendHTML(g) ? " " : "") + trendHTML(g) + "</div>" +
      src +
      "</li>";
  }

  window.PamoniPrices = {
    esc: esc, niceDate: niceDate, priceText: priceText, cityRows: cityRows, sellersOf: sellersOf, latestOf: latestOf,
    citiesWithPrices: citiesWithPrices, cityIndexable: cityIndexable, rowHTML: rowHTML, rangeRows: rangeRows, rangeHTML: rangeHTML, waNumber: waNumber, todayNumber: todayNumber
  };

  /* Price page rendering (only on pages with data-price-page) */
  var page = document.body.getAttribute("data-price-page");
  if (!page) return;
  var P = window.PAMONI_PRICES;
  if (!P) return;
  var ROOT = document.body.getAttribute("data-root") || "";

  function track(name, params) { if (typeof window.gtag === "function") window.gtag("event", name, params || {}); }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("[data-price-wa], [data-seller-wa], [data-join-wa]");
    if (!a) return;
    track("whatsapp_click", { link_type: a.hasAttribute("data-join-wa") ? "seller_join" : "price_seller", from: "prices", city: page });
  });


  /* "What did you pay today?" buyer form. Goes to the same Web3Forms inbox as the other Pamoni forms (hello@).
     Nothing shows on the site until Pamoni checks it and adds it to data/prices.js. */
  function setupPaid() {
    var form = document.getElementById("paid-form");
    if (!form) return;
    var done = document.getElementById("paid-done"), fail = document.getElementById("paid-fail");
    var btn = document.getElementById("paid-btn");
    var fields = {
      item: { el: document.getElementById("paid-item"), err: document.getElementById("e-paid-item") },
      price: { el: document.getElementById("paid-price"), err: document.getElementById("e-paid-price") },
      city: { el: document.getElementById("paid-city"), err: document.getElementById("e-paid-city") }
    };
    function setErr(f, msg) {
      if (msg) { f.el.setAttribute("aria-invalid", "true"); f.err.textContent = msg; f.err.hidden = false; }
      else { f.el.removeAttribute("aria-invalid"); f.err.hidden = true; f.err.textContent = ""; }
    }
    function priceNum(v) {
      var t = String(v || "").replace(/[\u20A6,\s]/g, "");
      if (!/^\d+(\.\d+)?$/.test(t)) return null;
      var n = Number(t);
      return n > 0 && n < 100000000 ? n : null;
    }
    Object.keys(fields).forEach(function (k) {
      var f = fields[k];
      f.el.addEventListener("input", function () { if (f.el.getAttribute("aria-invalid") === "true") setErr(f, ""); });
      f.el.addEventListener("change", function () { if (f.el.getAttribute("aria-invalid") === "true") setErr(f, ""); });
    });
    var preset = document.body.getAttribute("data-price-page");
    if (preset && preset !== "all" && fields.city.el && !fields.city.el.value) fields.city.el.value = preset;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var item = fields.item.el.value.trim();
      var price = priceNum(fields.price.el.value);
      var citySlug = fields.city.el.value;
      var cityObj = citySlug ? cityBySlug(citySlug) : null;
      var market = (document.getElementById("paid-market") || { value: "" }).value.trim();
      var unit = (document.getElementById("paid-unit") || { value: "" }).value.trim();
      var firstBad = null;
      setErr(fields.item, item.length > 1 ? "" : "Enter the item, like Rice or Tomatoes.");
      if (item.length <= 1) firstBad = firstBad || fields.item.el;
      setErr(fields.price, price != null ? "" : "Enter the price you paid in naira, like 4500.");
      if (price == null) firstBad = firstBad || fields.price.el;
      setErr(fields.city, cityObj ? "" : "Choose the city.");
      if (!cityObj) firstBad = firstBad || fields.city.el;
      if (firstBad) { firstBad.focus({ preventScroll: true }); return; }
      fail.hidden = true;
      var honey = document.getElementById("paid-honey");
      var isBot = honey && honey.value.length > 0;
      var fd = new FormData();
      fd.append("access_key", "65df9c75-1080-4b23-8cbc-e96f34219c7c");
      fd.append("subject", "Buyer price report: " + item + ", " + cityObj.name);
      fd.append("from_name", "Pamoni Website");
      fd.append("form_type", "buyer_price_report");
      fd.append("Item", item);
      fd.append("Unit", unit || "Not given");
      fd.append("Price paid (naira)", String(price));
      fd.append("Market", market || "Not given");
      fd.append("City", cityObj.name);
      fd.append("Submitted at", new Date().toLocaleString("en-NG", { timeZone: "Africa/Lagos", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) + " WAT");
      var label = btn.textContent;
      btn.disabled = true; btn.textContent = "Sending...";
      form.setAttribute("aria-busy", "true");
      var send;
      if (isBot) send = Promise.resolve(true);
      else if (!window.fetch || !window.FormData) send = Promise.resolve(false);
      else {
        var ctrl = window.AbortController ? new AbortController() : null;
        var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 20000);
        send = fetch("https://api.web3forms.com/submit", { method: "POST", headers: { "Accept": "application/json" }, body: fd, signal: ctrl ? ctrl.signal : undefined }).then(function (res) {
          clearTimeout(timer);
          if (!res.ok) return false;
          return res.text().then(function (t) { try { return JSON.parse(t).success === true; } catch (x) { return false; } });
        }, function () { clearTimeout(timer); return false; });
      }
      send.then(function (ok) {
        btn.disabled = false; btn.textContent = label; form.removeAttribute("aria-busy");
        if (ok) {
          form.hidden = true;
          done.textContent = "Thank you. We check every price before it shows on the page.";
          done.hidden = false;
          done.focus({ preventScroll: true });
          if (!isBot) track("price_report_submit", { city: citySlug });
        } else {
          fail.hidden = false;
        }
      });
    });
  }

  function cityBySlug(slug) {
    return (P.cities || []).filter(function (c) { return c.slug === slug; })[0] || null;
  }
  function setText(id, text) { var el = document.getElementById(id); if (el) el.textContent = text; }

  setupPaid();
  if (page === "all") {
    var list = document.getElementById("city-cards");
    if (!list) return;
    list.innerHTML = (P.cities || []).map(function (c) {
      var rows = cityRows(P, c.slug);
      var sub = rows.length ? "Updated " + niceDate(latestOf(rows)) : "";
      return '<li><a class="city-card" href="' + esc(c.slug) + '/"><strong><span class="sr-only">Food prices in </span>' + esc(c.name) + '</strong>' + (sub ? '<span>' + esc(sub) + '</span>' : '') + '</a></li>';
    }).join("");
    return;
  }

  var city = cityBySlug(page);
  if (!city) return;
  var rows = cityRows(P, page);
  var filled = document.getElementById("price-filled");
  var empty = document.getElementById("price-empty");
  var report = document.getElementById("price-report");
  if (report) report.hidden = !rows.length;
  var alertBox = document.getElementById("price-alert");
  if (alertBox) alertBox.hidden = !!rows.length;
  setupAlert(city, page);
  if (!rows.length) {
    if (filled) filled.hidden = true;
    if (empty) empty.hidden = false;
    return;
  }
  if (empty) empty.hidden = true;
  if (filled) filled.hidden = false;
  var ul = document.getElementById("price-rows");
  var ranges = rangeRows(P, page);
  if (ul) ul.innerHTML = ranges.map(function (r) { return rangeHTML(r, ROOT); }).join("");
  var newest = latestOf(rows);
  var reportCount = ranges.reduce(function (n, r) { return n + r.reports; }, 0);
  setText("price-updated", "Updated " + niceDate(newest) + ", from " + reportCount + (reportCount === 1 ? " price report" : " price reports") + " in the last 7 days");

  /* Sellers who sent prices, up to 3, each with a WhatsApp button */
  var box = document.getElementById("price-sellers");
  var wrap = document.getElementById("price-sellers-wrap");
  if (box) {
    var seen = {}, cards = [];
    rows.forEach(function (r) {
      var name = String(r.seller || "").trim();
      var key = name.toLowerCase();
      if (!name || seen[key] || cards.length >= 3) return;
      seen[key] = true;
      var wa = waNumber(r.whatsapp);
      var items = rows.filter(function (x) { return String(x.seller || "").trim().toLowerCase() === key; }).map(function (x) { return String(x.item).trim(); });
      cards.push('<div class="seller-card"><h3>' + esc(name) + '</h3><p>' + esc(items.join(", ")) + '</p>' +
        (wa ? '<a class="btn-wa" data-seller-wa href="https://wa.me/' + wa + '?text=' + encodeURIComponent("Hi " + name + ", I found you on Pamoni and would like to ask about your prices.") + '" target="_blank" rel="noopener">Message on WhatsApp</a>' : '') +
        '</div>');
    });
    box.innerHTML = "";
    if (wrap) wrap.hidden = true;
  }

  function setupAlert(city, slug) {
    var form = document.getElementById("alert-form");
    if (!form) return;
    var input = document.getElementById("alert-wa"), err = document.getElementById("e-alert-wa");
    var done = document.getElementById("alert-done"), fail = document.getElementById("alert-fail");
    var btn = document.getElementById("alert-btn");
    function setErr(msg) {
      if (msg) { input.setAttribute("aria-invalid", "true"); err.textContent = msg; err.hidden = false; }
      else { input.removeAttribute("aria-invalid"); err.hidden = true; err.textContent = ""; }
    }
    function phoneOk(v) {
      var d = String(v || "").replace(/[\s\-().]/g, "");
      if (d.charAt(0) === "+") d = d.slice(1);
      return /^234[789]\d{9}$/.test(d) || /^0[789]\d{9}$/.test(d);
    }
    input.addEventListener("input", function () { if (input.getAttribute("aria-invalid") === "true" && phoneOk(input.value)) setErr(""); });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var phone = input.value.trim();
      if (!phoneOk(phone)) { setErr("Enter a valid WhatsApp number, like 0803 000 0000."); input.focus({ preventScroll: true }); return; }
      setErr("");
      fail.hidden = true;
      var honey = document.getElementById("alert-honey");
      var isBot = honey && honey.value.length > 0;
      var fd = new FormData();
      fd.append("access_key", "65df9c75-1080-4b23-8cbc-e96f34219c7c");
      fd.append("subject", "Price alert");
      fd.append("from_name", "Pamoni Website");
      fd.append("form_type", "price_alert");
      fd.append("City", city.name);
      fd.append("WhatsApp", phone);
      fd.append("Submitted at", new Date().toLocaleString("en-NG", { timeZone: "Africa/Lagos", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) + " WAT");
      var label = btn.textContent;
      btn.disabled = true; btn.textContent = "Sending...";
      form.setAttribute("aria-busy", "true");
      var send;
      if (isBot) send = Promise.resolve(true);
      else if (!window.fetch || !window.FormData) send = Promise.resolve(false);
      else {
        var ctrl = window.AbortController ? new AbortController() : null;
        var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 20000);
        send = fetch("https://api.web3forms.com/submit", { method: "POST", headers: { "Accept": "application/json" }, body: fd, signal: ctrl ? ctrl.signal : undefined }).then(function (res) {
          clearTimeout(timer);
          if (!res.ok) return false;
          return res.text().then(function (t) { try { return JSON.parse(t).success === true; } catch (x) { return false; } });
        }, function () { clearTimeout(timer); return false; });
      }
      send.then(function (ok) {
        btn.disabled = false; btn.textContent = label; form.removeAttribute("aria-busy");
        if (ok) {
          form.hidden = true;
          done.textContent = "You are on the list. We will message you on WhatsApp when " + city.name + " prices start.";
          done.hidden = false;
          done.focus({ preventScroll: true });
          if (!isBot) track("price_alert_signup", { city: slug });
        } else {
          fail.hidden = false;
        }
      });
    });
  }
})();
