/* Pamoni group tools: member self-check, Organizer reminders, weekly summary and Status share. */
(function () {
  "use strict";

  var groups = Array.isArray(window.LIVE_GROUPS) ? window.LIVE_GROUPS.filter(function (g) { return g && !g.example; }) : [];
  var trackers = window.PAMONI_TRACKERS || {};
  var holder = document.getElementById("single-group-card");
  if (!holder) return;

  function track(name, params) {
    try {
      if (typeof window.PamoniCount !== "function" || !params) return;
      if (name === "status_share_open") window.PamoniCount("status-open", params.group_slug);
      else if (name === "status_share_image") window.PamoniCount("status-picture", params.group_slug);
      else if (name === "status_share_text") window.PamoniCount("status-copy", params.group_slug);
    } catch (err) {}
  }
  document.addEventListener("click", function (e) {
    try {
      var dl = e.target && e.target.closest ? e.target.closest("#pt-status-download") : null;
      if (dl && e.isTrusted && typeof window.PamoniCount === "function") {
        window.PamoniCount("status-picture", (document.body.getAttribute("data-page-group") || "").trim().toLowerCase());
      }
    } catch (err) {}
  });
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function slugOf(g) {
    if (g && g.slug) return String(g.slug).trim().toLowerCase();
    return String((g && g.name) || "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  }
  /* The group whose own page this is (/mimi/ sets data-page-group="mimi"). Old links use ?group=. */
  var PAGE_GROUP = (document.body.getAttribute("data-page-group") || "").trim().toLowerCase();
  var ROOT = document.body.getAttribute("data-root") || "";
  function param(name) {
    var v = "";
    try { v = (new URLSearchParams(location.search).get(name) || "").trim(); } catch (e) { v = ""; }
    if (name === "group" && !v) v = PAGE_GROUP;
    return v;
  }
  /* Path of the site root, also when this page sits in /mimi/ */
  function basePath() {
    var p = (location.pathname || "/").replace(/index\.html?$/i, "");
    if (p.charAt(p.length - 1) !== "/") p = p.slice(0, p.lastIndexOf("/") + 1);
    var up = (ROOT.match(/\.\.\//g) || []).length;
    for (var i = 0; i < up; i++) p = p.replace(/[^\/]*\/$/, "");
    return p;
  }
  function origin() {
    return location.protocol !== "file:" && location.origin && location.origin !== "null" ? location.origin : "https://usepamoni.com";
  }
  function groupLink(slug) { return origin() + basePath() + encodeURIComponent(slug) + "/"; }
  function memberLink(slug, id) { return origin() + basePath() + encodeURIComponent(slug) + "/?m=" + encodeURIComponent(id); }
  function waNumber(num) {
    var d = String(num || "").replace(/\D/g, "");
    if (d.charAt(0) === "0") d = "234" + d.slice(1);
    return d;
  }
  function naira(n) { return "\u20A6" + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function toNumber(v) { var d = String(v == null ? "" : v).replace(/[^\d.]/g, ""); return d ? parseFloat(d) : 0; }
  function plansOf(g) { return g.plans || g.packages || []; }
  function planOf(g, name) {
    var list = plansOf(g), key = String(name || "").trim().toLowerCase();
    for (var i = 0; i < list.length; i++) if (String(list[i].name || "").trim().toLowerCase() === key) return list[i];
    return null;
  }
  function cleanGroupLink(slug) { return groupLink(slug).replace(/\/+$/, ""); }
  function lowestPlan(g) {
    var best = null;
    plansOf(g).forEach(function (p) {
      var n = toNumber(p && (p.monthly || p.price));
      if (n && (!best || n < best.amount)) best = { amount: n, plan: p };
    });
    return best;
  }
  function planUnitOf(g, p) {
    var raw = p && p.unit != null ? p.unit : (g && g.priceUnit != null ? g.priceUnit : "");
    return String(raw || "").trim().toLowerCase();
  }
  function unitPhrase(u) {
    if (u === "daily" || u === "/day" || u === "per day" || u === "day") return "a day";
    if (u === "weekly" || u === "/wk" || u === "/week" || u === "per week" || u === "week") return "a week";
    if (u === "monthly" || u === "/mo" || u === "/month" || u === "per month" || u === "month" || !u) return "a month";
    if (u === "yearly" || u === "/yr" || u === "/year" || u === "per year" || u === "year") return "a year";
    if (u.charAt(0) === "/") return "per " + u.slice(1);
    return u;
  }
  function lowestMonthly(g) {
    var best = lowestPlan(g);
    return best ? best.amount : 0;
  }
  var MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function ordinal(n) {
    var s = ["th", "st", "nd", "rd"], v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  }

  /* Icons (Lucide style) */
  var I = {
    search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
    copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>',
    share: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" x2="12" y1="2" y2="15"/></svg>',
    image: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>',
    download: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>',
    link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
    bell: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>',
    lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
    send: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"/><path d="m21.854 2.147-10.94 10.939"/></svg>'
  };
  var waIcon = '<svg class="icon-wa" viewBox="0 0 24 24" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.876 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.693.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413"/></svg>';
  var seal = '<svg class="verified-seal" viewBox="0 0 24 24" aria-hidden="true"><path class="seal-shape" d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/><path class="seal-check" d="m9 12 2 2 4-4"/></svg>';

  /* Toast */
  var toastEl = null, toastTimer = null;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "pt-toast";
      toastEl.setAttribute("role", "status");
      toastEl.setAttribute("aria-live", "polite");
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("is-on"); }, 2800);
  }
  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", "");
    ta.style.position = "fixed"; ta.style.top = "0"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }
  function copyText(text, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { toast(okMsg); return true; }, function () { return copyLater(text, okMsg); });
    }
    return Promise.resolve(copyLater(text, okMsg));
  }
  // Copying can fail after an await (the tap is no longer "recent"). Offer a press-and-hold copy instead.
  function copyLater(text, okMsg) {
    if (fallbackCopy(text)) { toast(okMsg); return true; }
    showCopyBox(text);
    return false;
  }
  function showCopyBox(text) {
    var old = document.getElementById("pt-copybox");
    if (old) old.parentNode.removeChild(old);
    var box = document.createElement("div");
    box.id = "pt-copybox";
    box.className = "pt-copybox";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", "Copy this message");
    box.innerHTML = '<div class="pt-copybox-inner"><p class="pt-copybox-title">Press and hold the text to copy it</p><textarea readonly rows="7"></textarea>' +
      '<button class="pt-btn pt-btn-pine" type="button" data-pt-copybox-close>Done</button></div>';
    box.querySelector("textarea").value = text;
    document.body.appendChild(box);
    var ta = box.querySelector("textarea");
    ta.focus(); ta.select();
  }
  document.addEventListener("click", function (e) {
    var box = document.getElementById("pt-copybox");
    if (!box) return;
    if (e.target === box || (e.target.closest && e.target.closest("[data-pt-copybox-close]"))) box.parentNode.removeChild(box);
  });
  function flash(btn, msg) {
    var label = btn.querySelector("span");
    if (!label) return;
    var prev = label.getAttribute("data-label") || label.textContent;
    label.setAttribute("data-label", prev);
    label.textContent = msg;
    clearTimeout(btn._flash);
    btn._flash = setTimeout(function () { label.textContent = prev; }, 2200);
  }

  /* ---------- Tracker model ---------- */
  function trackerFor(slug) {
    var t = trackers[slug];
    if (!t || !t.trackerOn || !Array.isArray(t.members) || !t.members.length) return null;
    return t;
  }
  function unitWord(t, n) {
    var u = t.schedule === "monthly" ? "month" : "payment";
    return n === 1 ? u : u + "s";
  }
  function memberCalc(g, t, m) {
    var plan = planOf(g, m.package);
    var each = plan ? toNumber(plan.monthly) : 0;
    var total = plan ? toNumber(plan.total) : 0;
    var count = t.months || (each && total ? Math.round(total / each) : 0);
    if (!total && each && count) total = each * count;
    var paid = Math.max(0, Math.min(count || 0, parseInt(m.paid, 10) || 0));
    var paidAmt = paid * each;
    var current = t.current ? Math.max(1, Math.min(count || t.current, parseInt(t.current, 10))) : 0;
    var behind = current ? Math.max(0, current - paid) : 0;
    var state = paid >= count && count ? "done" : (current && paid >= current ? "uptodate" : (behind > 1 || (behind === 1 && paid < current - 1) ? "behind" : (behind ? "due" : "uptodate")));
    if (behind > 1) state = "behind";
    return {
      plan: plan, each: each, total: total, count: count, paid: paid, paidAmt: paidAmt,
      left: Math.max(0, total - paidAmt), current: current, behind: behind, state: state,
      owedNow: behind * each
    };
  }
  function dueName(t, c) {
    if (t.dueLabel) return t.dueLabel;
    if (t.schedule === "monthly" && c.current) return MONTH_NAMES[c.current - 1] || "";
    return c.current ? "payment " + c.current : "";
  }
  function statusLabel(t, c) {
    if (c.state === "done") return "All paid";
    if (c.state === "uptodate") return "Paid up";
    if (c.state === "behind") return c.behind + " " + unitWord(t, c.behind) + " behind";
    return (dueName(t, c) ? dueName(t, c) + " due" : "Due");
  }
  function statusClass(c) {
    return c.state === "done" || c.state === "uptodate" ? "pt-s-paid" : (c.state === "behind" ? "pt-s-late" : "pt-s-due");
  }
  function firstName(m) { return String(m.name || "").trim().split(/\s+/)[0] || ""; }

  function reminderText(g, t, m) {
    var c = memberCalc(g, t, m);
    var lines = ["Hello " + firstName(m) + ", hope you are well."];
    var due = dueName(t, c);
    var head = "A kind reminder about your " + (c.plan ? c.plan.name + " package" : "package") + " with " + g.name + ".";
    lines.push(head);
    lines.push("");
    lines.push("Paid so far: " + naira(c.paidAmt) + " (" + c.paid + " of " + c.count + " " + unitWord(t, 2) + ")");
    lines.push("Left to pay: " + naira(c.left));
    if (c.behind === 1) {
      lines.push((due ? due + " payment" : "Payment") + " due: " + naira(c.owedNow) + (t.dueDate ? " by " + t.dueDate : ""));
    } else if (c.behind > 1) {
      var from = t.schedule === "monthly" && c.current - c.behind >= 0 ? MONTH_NAMES[c.current - c.behind] : "";
      var span = from && due && t.schedule === "monthly" ? from + " to " + due : c.behind + " " + unitWord(t, 2);
      lines.push("Still to pay for " + span + ": " + naira(c.owedNow) + (t.dueDate ? ", due by " + t.dueDate : ""));
    }
    lines.push("");
    lines.push("Check your payments here: " + memberLink(slugOf(g), m.id));
    lines.push("Thank you.");
    return lines.join("\n");
  }

  function summaryStats(g, t) {
    var s = { total: t.members.length, upToDate: 0, collected: 0, owing: 0 };
    t.members.forEach(function (m) {
      var c = memberCalc(g, t, m);
      s.collected += c.paidAmt;
      if (c.state === "done" || c.state === "uptodate") s.upToDate++; else s.owing++;
    });
    return s;
  }
  function summaryText(g, t) {
    var s = summaryStats(g, t);
    var lines = [(t.week ? "Week " + t.week + " update" : "Group update") + " from " + g.name];
    var due = t.dueLabel || (t.schedule === "monthly" && t.current ? MONTH_NAMES[t.current - 1] : "");
    lines.push(s.upToDate + " of " + s.total + " members " + (due ? "have paid for " + due : "are paid up") + ".");
    lines.push(naira(s.collected) + " collected so far.");
    var del = t.delivery || g.distribution;
    if (del) lines.push("Delivery: " + del + ".");
    lines.push("");
    lines.push((t.publicNames ? "See everyone's progress: " : "Check your own payments: ") + groupLink(slugOf(g)));
    return lines.join("\n");
  }

  /* ---------- Member record card ---------- */
  function monthsHTML(t, c) {
    if (t.schedule !== "monthly" || !c.count || c.count > 24) return "";
    var items = [];
    for (var i = 0; i < c.count; i++) {
      var cls, label;
      if (i < c.paid) { cls = "pt-m-paid"; label = "Paid"; }
      else if (c.current && i < c.current - 1) { cls = "pt-m-late"; label = "Overdue"; }
      else if (c.current && i === c.current - 1) { cls = "pt-m-due"; label = "Due"; }
      else { cls = "pt-m-next"; label = "Coming"; }
      items.push('<li class="pt-month ' + cls + (c.current && i === c.current - 1 ? " is-current" : "") + '"><span>' + MONTH_SHORT[i % 12] + '</span><small>' + label + "</small></li>");
    }
    return '<ol class="pt-months" aria-label="Payments by month">' + items.join("") + "</ol>";
  }
  function recordHTML(g, t, m, opts) {
    opts = opts || {};
    var c = memberCalc(g, t, m);
    var pct = c.count ? Math.round(c.paid / c.count * 100) : 0;
    var pkgItems = c.plan && Array.isArray(c.plan.items) ? c.plan.items : [];
    var html = '<article class="pt-record" aria-live="polite">';
    html += '<div class="pt-rec-head"><div><p class="pt-rec-name">' + esc(m.name) + '</p><p class="pt-rec-sub">' + esc(c.plan ? c.plan.name + " package" : m.package || "") + "</p></div>" +
      '<span class="pt-status ' + statusClass(c) + '">' + esc(statusLabel(t, c)) + "</span></div>";
    html += '<div class="pt-totals"><div><p class="pt-k">Paid so far</p><p class="pt-v">' + naira(c.paidAmt) + '</p></div><div><p class="pt-k">Left to pay</p><p class="pt-v">' + naira(c.left) + "</p></div></div>";
    html += '<div class="pt-progress"><div class="pt-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + c.count + '" aria-valuenow="' + c.paid + '" aria-label="Payments made"><div data-pt-width="' + esc(pct) + '%"></div></div>' +
      '<p class="pt-progress-text">' + c.paid + " of " + c.count + " " + unitWord(t, 2) + " paid" + (c.each ? ", " + naira(c.each) + " each" : "") + "</p></div>";
    html += monthsHTML(t, c);
    if (c.behind && t.dueDate) html += '<p class="pt-due-note">Next payment due by ' + esc(t.dueDate) + ".</p>";
    if (pkgItems.length) {
      html += '<details class="pt-package"><summary>Your package: ' + esc(c.plan.name) + (c.plan.monthly ? ", " + esc(c.plan.monthly) + " a month" : "") + '</summary><ul>' +
        pkgItems.map(function (it) { return "<li>" + I.check + "<span>" + esc(it) + "</span></li>"; }).join("") + "</ul></details>";
    }
    var delivery = t.delivery || g.distribution;
    if (delivery) html += '<p class="pt-delivery">Package delivery: ' + esc(delivery) + (t.deliveryVerified ? " " + seal.replace('class="verified-seal"', 'class="verified-seal pt-seal-inline"') + " <span>Delivery Verified</span>" : "") + "</p>";
    if (opts.personalLink) {
      html += '<div class="pt-actions"><button class="pt-btn pt-btn-outline" type="button" data-pt-copy-link="' + esc(m.id) + '">' + I.link + '<span>Copy my link</span></button></div>';
      html += '<p class="pt-hint">Save your link to check your payments any time without searching.</p>';
    }
    if (t.updated) html += '<p class="pt-updated">Last updated ' + esc(t.updated) + ".</p>";
    html += "</article>";
    return html;
  }

  /* ---------- Public member self-check ---------- */
  function findMember(t, q) {
    q = String(q || "").trim().toLowerCase();
    if (!q) return [];
    return t.members.filter(function (m) { return String(m.name || "").toLowerCase().indexOf(q) !== -1; });
  }
  function memberById(t, id) {
    id = String(id || "").trim().toLowerCase();
    for (var i = 0; i < t.members.length; i++) if (String(t.members[i].id).toLowerCase() === id) return t.members[i];
    return null;
  }
  function selfCheckHTML(g, t, slug) {
    var mid = param("m");
    var picked = mid ? memberById(t, mid) : null;
    var html = '<section class="pt-card pt-self" id="pt-self" aria-labelledby="pt-self-title">';
    html += '<h2 class="pt-title" id="pt-self-title">Check your payments</h2>';
    if (mid && !picked) html += '<p class="pt-lead">That link did not match a member. Search your name below, or ask ' + esc(g.name) + " for your link.</p>";
    else html += '<p class="pt-lead">Type your name to see what you have paid, what is left and your package.</p>';
    html += '<label class="sr-only" for="pt-search">Your name</label><div class="pt-search">' + I.search +
      '<input id="pt-search" type="search" autocomplete="off" enterkeyhint="search" placeholder="Your name"></div>';
    html += '<div class="pt-results" id="pt-results"></div>';
    html += '<div id="pt-record-slot">' + (picked ? recordHTML(g, t, picked, { personalLink: true }) : "") + "</div>";
    if (t.publicNames) html += progressListHTML(g, t);
    html += '<p class="pt-foot-note">Something look wrong? Message ' + esc(g.name) + " on WhatsApp.</p>";
    html += "</section>";
    return html;
  }
  function progressListHTML(g, t) {
    var rows = t.members.map(function (m) {
      var c = memberCalc(g, t, m);
      return '<li><span class="pt-pl-name">' + esc(m.name) + '</span><span class="pt-pl-paid">' + c.paid + " of " + c.count + '</span><span class="pt-status ' + statusClass(c) + '">' + esc(statusLabel(t, c)) + "</span></li>";
    }).join("");
    return '<details class="pt-progress-list"><summary>Everyone\'s progress</summary><ul>' + rows + "</ul></details>";
  }

  /* ---------- Organizer view ---------- */
  function organizerHTML(g, t, slug) {
    var s = summaryStats(g, t);
    var html = '<section class="pt-card pt-org" id="pt-org" aria-labelledby="pt-org-title">';
    html += '<p class="pt-private">' + I.lock + "<span>Organizer view. Only people with this link can open it.</span></p>";
    html += '<h2 class="pt-title" id="pt-org-title">' + esc(g.name) + "</h2>";
    html += '<div class="pt-stats"><div><p class="pt-k">Members</p><p class="pt-v">' + s.total + '</p></div><div><p class="pt-k">Paid up</p><p class="pt-v">' + s.upToDate + '</p></div><div><p class="pt-k">Collected</p><p class="pt-v">' + naira(s.collected) + "</p></div></div>";

    html += '<div class="pt-block"><h3 class="pt-block-title">Weekly summary</h3><pre class="pt-preview" id="pt-summary-text">' + esc(summaryText(g, t)) + "</pre>" +
      '<div class="pt-actions"><button class="pt-btn pt-btn-pine" type="button" data-pt-summary="share">' + I.send + '<span>Share on WhatsApp</span></button>' +
      '<button class="pt-btn pt-btn-outline" type="button" data-pt-summary="copy">' + I.copy + "<span>Copy</span></button></div></div>";

    html += '<div class="pt-block"><div class="pt-block-head"><h3 class="pt-block-title">Members</h3>' +
      '<div class="pt-filters" role="group" aria-label="Show members"><button type="button" class="pt-filter" data-pt-filter="owing" aria-pressed="true">Still owe (' + s.owing + ')</button>' +
      '<button type="button" class="pt-filter" data-pt-filter="all" aria-pressed="false">All (' + s.total + ")</button></div></div>";
    html += '<ul class="pt-rows" id="pt-rows"></ul><p class="pt-empty" id="pt-rows-empty" hidden>Everyone is paid up.</p></div>';
    html += '<p class="pt-foot-note">Reminders open WhatsApp with the message ready. Pick the member\'s chat and send. Pamoni does not keep members\' phone numbers.</p>';
    html += "</section>";
    return html;
  }
  function rowsHTML(g, t, filter) {
    var list = t.members.filter(function (m) {
      if (filter !== "owing") return true;
      var c = memberCalc(g, t, m);
      return !(c.state === "done" || c.state === "uptodate");
    });
    return { empty: !list.length, html: list.map(function (m) {
      var c = memberCalc(g, t, m);
      var owes = !(c.state === "done" || c.state === "uptodate");
      return '<li class="pt-row"><div class="pt-row-main"><p class="pt-row-name">' + esc(m.name) + '</p><p class="pt-row-meta">' + esc(c.plan ? c.plan.name : m.package || "") + ", " + naira(c.paidAmt) + " paid, " + naira(c.left) + " left</p></div>" +
        '<span class="pt-status ' + statusClass(c) + '">' + esc(statusLabel(t, c)) + "</span>" +
        '<div class="pt-row-actions">' +
        (owes ? '<button class="pt-btn pt-btn-pine pt-btn-sm" type="button" data-pt-remind="' + esc(m.id) + '">' + I.bell + "<span>Remind</span></button>" : "") +
        '<button class="pt-btn pt-btn-outline pt-btn-sm" type="button" data-pt-member-link="' + esc(m.id) + '" aria-label="Copy ' + esc(m.name) + '\'s personal link">' + I.link + "<span>Link</span></button>" +
        "</div></li>";
    }).join("") };
  }

  /* ---------- Share to Status ---------- */
  function statusText(g, slug) {
    var best = lowestPlan(g);
    var low = best ? best.amount : 0;
    var pending = g.verified === false;
    var count = plansOf(g).length;
    var lines = [g.name + (g.city ? " in " + g.city : "") + (pending ? " is now on Pamoni." : " is now Verified on Pamoni.")];
    if (low) {
      var phrase = unitPhrase(planUnitOf(g, best.plan));
      lines.push((count === 1 ? "Package is " : "Packages start from ") + naira(low) + " " + phrase + ".");
    }
    lines.push((pending ? (low ? "See packages and prices here: " : "See products here: ") : "See packages, prices and past deliveries here: ") + cleanGroupLink(slug));
    return lines.join("\n");
  }
  function statusShareHTML(g, slug) {
    return '<div class="pt-status-share" id="pt-status-share">' +
      '<button class="pt-status-btn" type="button" data-pt-status="open" aria-expanded="false" aria-controls="pt-status-panel">' + I.image + "<span>Share to Status</span></button>" +
      '<div class="pt-status-panel" id="pt-status-panel" hidden>' +
        '<p class="pt-status-title">Share on WhatsApp Status</p>' +
        '<div class="pt-status-body"><img class="pt-status-img" id="pt-status-img" alt="Status picture for ' + esc(g.name) + '" width="1080" height="' + ((g.isSeller || g.statusLayout === "fullscreen") ? 1920 : 1350) + '" hidden>' +
        '<div class="pt-status-side"><pre class="pt-preview" id="pt-status-text">' + esc(statusText(g, slug)) + "</pre>" +
        '<div class="pt-actions pt-actions-stack">' +
          '<button class="pt-btn pt-btn-pine" type="button" data-pt-status="image">' + I.share + "<span>Share picture</span></button>" +
          '<button class="pt-btn pt-btn-outline" type="button" data-pt-status="text">' + I.copy + "<span>Copy text and link</span></button>" +
          '<a class="pt-btn pt-btn-outline" id="pt-status-download" download="' + esc(slug) + '-pamoni-status.jpg" hidden>' + I.download + "<span>Save picture</span></a>" +
        "</div></div></div>" +
        '<p class="pt-hint">Post the picture on your Status. Then copy the text and add the link, so people can tap through to your page.</p>' +
      "</div></div>";
  }

  function loadImage(src) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = src;
    });
  }
  function drawCover(ctx, img, x, y, w, h) {
    var r = Math.max(w / img.width, h / img.height);
    var sw = w / r, sh = h / r;
    var sx = (img.width - sw) / 2, sy = (img.height - sh) * 0.35;
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  }
  function wrapText(ctx, text, maxWidth) {
    var words = String(text).split(/\s+/), lines = [], line = "";
    words.forEach(function (w) {
      var test = line ? line + " " + w : w;
      if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = w; } else line = test;
    });
    if (line) lines.push(line);
    return lines;
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  /* Separate Status template for sellers. Savings groups keep the plan-card template below. */
  function sellerStatusPrice(g) {
    if (g.statusPrice) {
      var custom = String(g.statusPrice).trim();
      return /^From\s/i.test(custom) ? custom : "From " + custom;
    }
    var list = g.plans || g.packages || g.services || [];
    var min = 0;
    list.forEach(function (p) {
      var n = toNumber(p && (p.price || p.monthly));
      if (n && (!min || n < min)) min = n;
    });
    return min ? "From " + naira(min) : "";
  }
  function sellerStatusHeadline(g) {
    if (g.statusHeadline) return String(g.statusHeadline);
    var names = (g.plans || g.packages || g.services || []).map(function (p) {
      return String((p && (p.displayName || p.name)) || "").trim();
    }).filter(Boolean).slice(0, 3);
    names = names.map(function (n, i) {
      return i && /^[A-Z][a-z]/.test(n) ? n.charAt(0).toLowerCase() + n.slice(1) : n;
    });
    if (names.length === 3) return names[0] + ", " + names[1] + " and " + names[2];
    if (names.length === 2) return names[0] + " and " + names[1];
    if (names.length === 1) return names[0];
    return String(g.category || "Foodstuff");
  }
  // Status crops are fractions of the photo: [left, top, right, bottom].
  // By default keep the top of a tall photo and trim the bottom, where buckets usually are.
  function sellerStatusCrop(im, p, target) {
    var clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
    var num = function (v) { return typeof v === "number" && isFinite(v); };
    var l = 0, t = 0, r = im.width, b = im.height, manual = false;
    var c = p.statusCrop;
    if (Array.isArray(c) && c.length === 4 && c.every(num) &&
        c[0] >= 0 && c[1] >= 0 && c[2] <= 1 && c[3] <= 1 && c[2] > c[0] && c[3] > c[1]) {
      l = c[0] * im.width; t = c[1] * im.height; r = c[2] * im.width; b = c[3] * im.height;
      manual = true;
    }
    var rw = r - l, rh = b - t, aspect = rw / rh;
    var sw = rw, sh = rh;
    var fx = num(p.focusX) ? clamp(p.focusX, 0, 1) : .5;
    var fy = num(p.focusY) ? clamp(p.focusY, 0, 1) : 0;
    if (manual) { fx = .5; fy = 0; }
    if (aspect > target) sw = rh * target;
    else if (aspect < target) sh = rw / target;
    var sx = l + (rw - sw) * fx;
    var sy = t + (rh - sh) * fy;
    return [sx, sy, sw, sh];
  }

  function buildSellerStatusImage(g, slug) {
    var W = 1080, H = 1920, M = 48;
    var canvas = document.createElement("canvas");
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext("2d");
    var source = Array.isArray(g.statusPhotos) && g.statusPhotos.length ? g.statusPhotos : (g.photos || []);
    var excluded = {};
    (g.photos || []).forEach(function (p) { if (p && (p.flyer || p.excludeFromStatus || p.watermarked)) excluded[p.src] = true; });
    var galleryCrops = {};
    (g.photos || []).forEach(function (p) { if (p && p.src && p.statusCrop) galleryCrops[p.src] = p.statusCrop; });
    var seen = {};
    var photos = source.map(function (p) { return typeof p === "string" ? { src: p } : p; }).filter(function (p) {
      if (!p || !p.src || p.flyer || p.excludeFromStatus || p.watermarked || excluded[p.src] || seen[p.src]) return false;
      seen[p.src] = true; return true;
    });
    photos = photos.map(function (p) {
      if (p.statusCrop || !galleryCrops[p.src]) return p;
      var copy = {};
      for (var k in p) copy[k] = p[k];
      copy.statusCrop = galleryCrops[p.src];
      return copy;
    });
    function url(src) { return /^(https?:|data:|\/)/.test(src) ? src : ROOT + src; }
    var fontsReady = document.fonts && document.fonts.load ? Promise.all([
      document.fonts.load("800 88px 'Plus Jakarta Sans'"),
      document.fonts.load("700 48px 'Plus Jakarta Sans'"),
      document.fonts.load("600 36px 'Inter'")
    ]).catch(function () {}) : Promise.resolve();

    return Promise.all([
      fontsReady,
      Promise.all(photos.slice(0, 4).map(function (p) {
        return loadImage(url(p.src)).then(function (im) { return im ? { im: im, p: p } : null; });
      })),
      loadImage(basePath() + "assets/pamoni-pfp-1-together-p.svg")
    ]).then(function (res) {
      var imgs = res[1].filter(Boolean), logo = res[2];
      ctx.fillStyle = "#FBF7EE"; ctx.fillRect(0, 0, W, H);
      ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";

      function fit(text, weight, size, min, family, max) {
        while (size > min) {
          ctx.font = weight + " " + size + "px " + family;
          if (ctx.measureText(text).width <= max) break;
          size -= 1;
        }
        ctx.font = weight + " " + size + "px " + family;
        return size;
      }
      var J = "'Plus Jakarta Sans', sans-serif", I = "'Inter', sans-serif";
      var headline = sellerStatusHeadline(g);
      var hs = imgs.length ? 70 : 112, lines = [];
      for (; hs >= 48; hs -= 2) {
        ctx.font = "800 " + hs + "px " + J;
        lines = wrapText(ctx, headline, W - M * 2);
        if (lines.length <= (imgs.length ? 2 : 4) && lines.every(function (l) { return ctx.measureText(l).width <= W - M * 2; })) break;
        if (hs === 48) break;
      }
      // Balance two headline lines so the second line is not a single short word.
      if (lines.length === 2) {
        var words = headline.split(/\s+/), best = Infinity;
        for (var k = 1; k < words.length; k++) {
          var a = words.slice(0, k).join(" "), b = words.slice(k).join(" ");
          ctx.font = "800 " + hs + "px " + J;
          var diff = Math.abs(ctx.measureText(a).width - ctx.measureText(b).width);
          if (Math.max(ctx.measureText(a).width, ctx.measureText(b).width) <= W - M * 2 && diff < best) {
            best = diff; lines = [a, b];
          }
        }
      }
      ctx.fillStyle = "#06241C"; ctx.font = "800 " + hs + "px " + J;
      var lh = Math.round(hs * 1.06);
      var hy = (imgs.length ? 70 : 110) + Math.round(hs * .78);
      lines.forEach(function (line, i) { ctx.fillText(line, M, hy + i * lh); });

      var footH = 156, footTop = H - footH;
      var price = sellerStatusPrice(g);
      var isVerifiedSeller = g.verified !== false;
      var sellerTag = g.preview ? "" : String(g.tag || "");
      var place = String(g.state && g.state === g.city ? g.state : (g.city || g.state || g.location || ""));
      // Check whether place, badge and price fit on one row without touching.
      var badgeW = 0;
      if (isVerifiedSeller) {
        ctx.font = "700 29px " + J;
        badgeW = ctx.measureText("Verified by Pamoni").width + 74;
      } else if (sellerTag) {
        ctx.font = "700 29px " + J;
        badgeW = ctx.measureText(sellerTag).width + 36;
      }
      var priceW = 0;
      if (price) {
        fit(price, 800, 42, 30, J, 330);
        priceW = ctx.measureText(price).width;
      }
      var maxPlaceSameRow = (W - M * 2) - (badgeW ? badgeW + 24 : 0) - (priceW ? priceW + 24 : 0);
      var twoInfoRows = !!(place && (badgeW || priceW) && maxPlaceSameRow < 220);
      var infoSpace = twoInfoRows ? 272 : 194;
      var infoTop = footTop - infoSpace;
      var gridTop = imgs.length ? hy + (lines.length - 1) * lh + Math.round(hs * .24) + 44 : hy + (lines.length - 1) * lh + 54;
      var gap = 14, availH = infoTop - gridTop, availW = W - M * 2;
      var rows = imgs.length >= 3 ? 2 : 1;
      var cols = imgs.length >= 2 ? 2 : 1;
      var ch = Math.floor((availH - gap * (rows - 1)) / rows);
      var cw = Math.floor(ch * .75);
      var maxCw = Math.floor((availW - gap * (cols - 1)) / cols);
      if (cw > maxCw) { cw = maxCw; ch = Math.floor(cw * 4 / 3); }
      // Use the approved 486 x 648 portrait tiles; single photos can be larger.
      if (imgs.length >= 2 && cw > 486) { cw = 486; ch = 648; }
      // Distribute spare height, for example under a one-line headline, around the whole content block.
      var gridW = cols * cw + (cols - 1) * gap;
      var gridH = rows * ch + (rows - 1) * gap;
      var gridX = Math.round((W - gridW) / 2);
      var spare = Math.max(0, availH - gridH);
      if (imgs.length === 1) {
        // One photo fills more of the screen, but don't enlarge a small source too far.
        var singleMax = Math.max(486, Math.min(720, Math.round(imgs[0].im.width * 1.25)));
        if (cw > singleMax) {
          cw = singleMax; ch = Math.round(cw * 4 / 3);
          gridW = cw; gridH = ch; gridX = Math.round((W - cw) / 2);
          spare = Math.max(0, availH - gridH);
        }
      }
      if (imgs.length) {
        gridTop += Math.floor(spare / 2);
        // Keep the seller details directly below the photos, as in the approved four-photo layout.
        infoTop = gridTop + gridH + 20;
      }
      var showPackages = !!(g.statusShowPackages && imgs.length === 4 && plansOf(g).length);
      var packageH = 128;
      if (showPackages) {
        // Wider tiles keep more of each food photo and leave room for every package.
        cw = Math.floor((availW - gap) / 2);
        ch = 580;
        gridW = cw * 2 + gap; gridH = ch * 2 + gap;
        gridX = Math.round((W - gridW) / 2);
        gridTop = (imgs.length ? hy + (lines.length - 1) * lh + Math.round(hs * .24) + 44 : 0);
        var extra = footTop - 28 - (gridTop + gridH + 20 + packageH + (twoInfoRows ? 164 : 106));
        if (extra > 0) gridTop += Math.min(12, Math.floor(extra / 2));
        infoTop = gridTop + gridH + 20 + packageH;
      }
      var cells = [];
      imgs.slice(0, 4).forEach(function (_, idx) {
        var row = Math.floor(idx / cols), col = idx % cols;
        var x = gridX + col * (cw + gap);
        if (imgs.length === 3 && idx === 2) x = Math.round((W - cw) / 2);
        cells.push([x, gridTop + row * (ch + gap), cw, ch]);
      });
      cells.forEach(function (c, i) {
        var im = imgs[i].im, p = imgs[i].p;
        var x = c[0], y = c[1], w = c[2], h = c[3];
        var crop = sellerStatusCrop(im, p, w / h);
        ctx.save();
        roundRect(ctx, x, y, w, h, 24); ctx.clip();
        ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
        ctx.drawImage(im, crop[0], crop[1], crop[2], crop[3], x, y, w, h);
        ctx.restore();
      });

      if (showPackages) {
        var statusPlans = plansOf(g);
        var pkgTop = gridTop + gridH + 20;
        var pkgW = (gridW - gap * (statusPlans.length - 1)) / statusPlans.length;
        statusPlans.forEach(function (plan, idx) {
          var px = gridX + idx * (pkgW + gap);
          ctx.fillStyle = "#F1EADB"; roundRect(ctx, px, pkgTop, pkgW, packageH, 18); ctx.fill();
          ctx.textAlign = "center";
          var pn = String(plan.displayName || plan.name || "");
          ctx.fillStyle = "#3E4842"; fit(pn, 600, 29, 22, I, pkgW - 20);
          ctx.fillText(pn, px + pkgW / 2, pkgTop + 46);
          var pp = String(plan.monthly || plan.price || "");
          var pu = planUnitOf(g, plan);
          var pl = pp + (pu ? " " + pu : "");
          ctx.fillStyle = "#06241C"; fit(pl, 800, 32, 20, J, pkgW - 20);
          ctx.fillText(pl, px + pkgW / 2, pkgTop + 94);
          ctx.textAlign = "left";
        });
      }
      var nameY = infoTop + 64;
      ctx.fillStyle = "#06241C";
      fit(g.name, 700, 52, 34, J, W - M * 2);
      ctx.fillText(g.name, M, nameY);

      var rowY = nameY + 62;
      var badgeY = twoInfoRows ? rowY + 58 : rowY;
      var tx = M;
      if (place) {
        ctx.fillStyle = "#3E4842";
        fit(place, 600, 36, 26, I, twoInfoRows ? (W - M * 2) : Math.min(450, maxPlaceSameRow));
        ctx.fillText(place, M, rowY);
        if (!twoInfoRows) tx = M + ctx.measureText(place).width + 24;
      }

      if (isVerifiedSeller) {
        ctx.font = "700 29px " + J;
        ctx.fillStyle = "#E4F1E9"; roundRect(ctx, tx, badgeY - 36, badgeW, 50, 25); ctx.fill();
        drawVerifiedSeal(ctx, tx + 14, badgeY - 26, 30);
        ctx.fillStyle = "#14664A"; ctx.fillText("Verified by Pamoni", tx + 52, badgeY - 1);
      } else if (sellerTag) {
        ctx.font = "700 29px " + J;
        ctx.fillStyle = "#F1EADB"; roundRect(ctx, tx, badgeY - 34, badgeW, 47, 10); ctx.fill();
        ctx.fillStyle = "#06241C"; ctx.fillText(sellerTag, tx + 18, badgeY);
      }
      if (price) {
        ctx.fillStyle = "#14664A";
        fit(price, 800, 42, 28, J, 330);
        ctx.textAlign = "right"; ctx.fillText(price, W - M, badgeY); ctx.textAlign = "left";
      }

      ctx.fillStyle = "#0B3B2E"; ctx.fillRect(0, footTop, W, footH);
      var mark = 92, markY = footTop + (footH - mark) / 2;
      if (logo) {
        ctx.save(); roundRect(ctx, M, markY, mark, mark, 20); ctx.clip();
        ctx.drawImage(logo, M, markY, mark, mark); ctx.restore();
        ctx.strokeStyle = "rgba(251,247,238,.22)"; ctx.lineWidth = 2;
        roundRect(ctx, M + 1, markY + 1, mark - 2, mark - 2, 19); ctx.stroke();
      }
      var link = cleanGroupLink(slug).replace(/^https?:\/\//, "");
      var linkX = logo ? M + mark + 28 : M;
      fit(link, 800, 58, 28, J, W - M - linkX);
      ctx.fillStyle = "#F8CF63"; ctx.textBaseline = "middle";
      ctx.fillText(link, linkX, footTop + footH / 2 + 2);
      ctx.textBaseline = "alphabetic";
      return canvas;
    });
  }

  function drawVerifiedSeal(ctx, x, y, size) {
    var scale = size / 24;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = "#14664A";
    ctx.fill(new Path2D("M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"));
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke(new Path2D("m9 12 2 2 4-4"));
    ctx.restore();
  }

  function buildStatusImage(g, slug) {
    if (g.isSeller || g.statusLayout === "fullscreen") return buildSellerStatusImage(g, slug);
    var W = 1080, H = 1350, M = 56, maxW = W - M * 2;
    var canvas = document.createElement("canvas");
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext("2d");
    var photos = Array.isArray(g.photos) ? g.photos.filter(function (p) { return p && p.src && !p.flyer && !p.excludeFromStatus && !p.watermarked; }) : [];
    var photoSrc = g.logo || (photos[0] && photos[0].src) || "";
    if (photoSrc && !/^(https?:|data:|\/)/.test(photoSrc)) photoSrc = ROOT + photoSrc;
    var fontsReady = document.fonts && document.fonts.load ? Promise.all([
      document.fonts.load("800 72px 'Plus Jakarta Sans'"), document.fonts.load("600 40px 'Inter'"), document.fonts.load("700 36px 'Plus Jakarta Sans'")
    ]).catch(function () {}) : Promise.resolve();
    return Promise.all([fontsReady, photoSrc ? loadImage(photoSrc) : Promise.resolve(null), loadImage(basePath() + "assets/pamoni-pfp-1-together-p.svg")]).then(function (res) {
      var photo = res[1], logo = res[2];
      var J = "'Plus Jakarta Sans', sans-serif", I = "'Inter', sans-serif";
      function fit(text, weight, size, min, family, max) {
        while (size > min) {
          ctx.font = weight + " " + size + "px " + family;
          if (ctx.measureText(text).width <= max) break;
          size -= 1;
        }
        ctx.font = weight + " " + size + "px " + family;
        return size;
      }

      ctx.fillStyle = "#FBF7EE"; ctx.fillRect(0, 0, W, H);
      var photoH = 760;
      var plans = plansOf(g);
      if (photo) {
        ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, photoH); ctx.clip();
        drawCover(ctx, photo, 0, 0, W, photoH); ctx.restore();
      } else {
        ctx.fillStyle = "#0B3B2E"; ctx.fillRect(0, 0, W, photoH);
        ctx.textBaseline = "alphabetic";
        ctx.fillStyle = "#FBF7EE";
        var isRukkies = g.slug === "rukkies";
        var topTitle = isRukkies ? "Choose your daily plan" : "Foodstuff savings 2027";
        fit(topTitle, 800, 58, 38, J, W - 160);
        ctx.fillText(topTitle, 80, isRukkies ? 168 : 148);
        if (plans.length === 1 && !isRukkies) {
          var p0 = plans[0];
          var cardX = 80, cardY = 196, cardW = W - 160, cardH = 490;
          ctx.fillStyle = "#FBF7EE"; roundRect(ctx, cardX, cardY, cardW, cardH, 24); ctx.fill();
          var pName = String(p0.displayName || p0.name || "Package").trim();
          ctx.fillStyle = "#5E6761";
          fit(pName, 600, 34, 24, I, cardW - 88);
          ctx.fillText(pName, cardX + 44, cardY + 74);
          var pPrice = String(p0.monthly || p0.price || "").trim();
          var pU = planUnitOf(g, p0);
          var pLine = pPrice ? (pPrice + (pU ? " " + pU : "")) : "Ask on WhatsApp";
          ctx.fillStyle = "#06241C";
          fit(pLine, 800, 86, 44, J, cardW - 88);
          ctx.fillText(pLine, cardX + 44, cardY + 184);
          var pItems = Array.isArray(p0.items) ? p0.items.filter(Boolean) : [];
          if (p0.total) {
            ctx.fillStyle = "#14664A";
            fit(String(p0.total), 700, 32, 24, I, cardW - 88);
            ctx.fillText(String(p0.total), cardX + 44, cardY + 236);
          }
          if (pItems.length) {
            var divY = cardY + (p0.total ? 268 : 244);
            ctx.strokeStyle = "#E4DFD2"; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(cardX + 44, divY); ctx.lineTo(cardX + cardW - 44, divY); ctx.stroke();
            var colW = Math.floor((cardW - 88 - 32) / 2);
            pItems.slice(0, 4).forEach(function (item, idx) {
              var col = idx % 2, row = Math.floor(idx / 2);
              var ix = cardX + 44 + col * (colW + 32);
              var iy = divY + 58 + row * 58;
              ctx.fillStyle = "#06241C";
              fit(String(item), 600, 32, 22, I, colW);
              ctx.fillText(String(item), ix, iy);
            });
            if (pItems.length > 4) {
              var moreTxt = "Plus " + (pItems.length - 4) + " other items";
              ctx.fillStyle = "#14664A";
              fit(moreTxt, 700, 30, 22, I, cardW - 88);
              ctx.fillText(moreTxt, cardX + 44, divY + 178);
            }
          }
        } else if (plans.length) {
          var shown = plans.slice(0, 3);
          shown.forEach(function (p, i) {
            var top = isRukkies ? 228 + i * 235 : 204 + i * 165;
            var cardH = isRukkies ? 205 : 140;
            var cardW = W - 160;
            ctx.fillStyle = "#FBF7EE"; roundRect(ctx, 80, top, cardW, cardH, 22); ctx.fill();
            var priceText = String(p.monthly || p.price || "").trim();
            var u = planUnitOf(g, p);
            var priceLine = priceText ? (priceText + (u ? " " + u : "")) : "";
            if (isRukkies) {
              ctx.fillStyle = "#06241C";
              fit(priceLine || (p.displayName || p.name || ""), 800, 58, 36, J, cardW - 64);
              ctx.fillText(priceLine || (p.displayName || p.name || ""), 112, top + 88);
              var rightNote = i === 1 ? "Includes a goat" : "";
              var rightW = 0;
              if (rightNote) {
                ctx.fillStyle = "#14664A"; ctx.font = "700 32px " + I;
                rightW = ctx.measureText(rightNote).width;
                ctx.fillText(rightNote, W - 112 - rightW, top + 153);
              }
              if (p.total) {
                ctx.fillStyle = "#14664A";
                fit(String(p.total), 700, 38, 26, I, cardW - 64 - (rightW ? rightW + 24 : 0));
                ctx.fillText(String(p.total), 112, top + 153);
              }
              return;
            }
            var planName = String(p.displayName || p.name || "").trim();
            ctx.fillStyle = "#06241C";
            fit(planName, 700, 38, 26, J, cardW - 64);
            ctx.fillText(planName, 112, top + 58);
            var totalText = p.total ? String(p.total).trim() : "";
            var totalW = 0;
            if (totalText) {
              ctx.fillStyle = "#5E6761";
              fit(totalText, 600, 32, 24, I, Math.floor((cardW - 88) * 0.48));
              totalW = ctx.measureText(totalText).width;
              ctx.fillText(totalText, W - 112 - totalW, top + 108);
            }
            if (priceLine) {
              ctx.fillStyle = "#14664A";
              fit(priceLine, 700, 36, 24, I, cardW - 64 - (totalW ? totalW + 24 : 0));
              ctx.fillText(priceLine, 112, top + 108);
            }
          });
        }
      }

      var barH = 156, footTop = H - barH;
      ctx.textBaseline = "alphabetic";

      // Name: up to 2 lines, shrinking font if needed so long names never clip or crowd the layout
      var nameSize = 72, nameLines = [];
      for (; nameSize >= 42; nameSize -= 2) {
        ctx.font = "800 " + nameSize + "px " + J;
        nameLines = wrapText(ctx, g.name, maxW);
        if (nameLines.length <= 2 && nameLines.every(function (l) { return ctx.measureText(l).width <= maxW; })) break;
      }
      if (nameLines.length > 2) nameLines = nameLines.slice(0, 2);
      var nameLH = Math.round(nameSize * 1.16);

      // Location: use short city/state when full street address is long
      var place = String(g.location || g.city || "").trim();
      if (g.city && (g.verified === false || place.length > 42)) {
        place = g.city + (g.state && g.state !== g.city ? ", " + g.state : "");
      }

      var isVerified = g.verified !== false;
      var tagText = !isVerified && !g.preview ? String(g.tag || "").trim() : "";
      var hasBadge = isVerified || !!tagText;

      var best = lowestPlan(g);
      var low = best ? best.amount : 0;
      var summary = "";
      if (g.slug === "rukkies") {
        summary = "Registration fee: ₦2,000 one time";
      } else if (low) {
        var phrase = unitPhrase(planUnitOf(g, best.plan));
        if (plans.length === 1) summary = "1 package, " + naira(low) + " " + phrase;
        else summary = plans.length + " packages from " + naira(low) + " " + phrase;
      } else {
        summary = "Message us on WhatsApp for prices";
      }

      // Compute exact vertical stack inside [photoH + 34, footTop - 30]
      var gapPlace = place ? 52 : 0;
      var gapBadge = hasBadge ? 92 : 0;
      var gapSummary = summary ? 58 : 0;
      var contentH = nameLines.length * nameLH + gapPlace + gapBadge + gapSummary;
      var availTop = photoH + 34;
      var availH = (footTop - 30) - availTop;
      var topPad = Math.max(0, Math.round((availH - contentH) / 2));
      var y = availTop + topPad + Math.round(nameSize * 0.82);

      ctx.fillStyle = "#06241C";
      ctx.font = "800 " + nameSize + "px " + J;
      nameLines.forEach(function (ln, idx) {
        ctx.fillText(ln, M, y + idx * nameLH);
      });
      y += (nameLines.length - 1) * nameLH;

      if (place) {
        y += 52;
        ctx.fillStyle = "#5E6761";
        fit(place, 600, 38, 26, I, maxW);
        ctx.fillText(place, M, y);
      }

      if (isVerified) {
        y += 74;
        var badgeText = "Verified by Pamoni";
        ctx.font = "700 34px " + J;
        var bw = ctx.measureText(badgeText).width + 96;
        ctx.fillStyle = "#E4F1E9"; roundRect(ctx, M, y - 44, bw, 64, 32); ctx.fill();
        drawVerifiedSeal(ctx, M + 18, y - 31, 38);
        ctx.fillStyle = "#14664A"; ctx.fillText(badgeText, M + 68, y);
        y += 18;
      } else if (tagText) {
        y += 74;
        ctx.font = "700 34px " + J;
        var tw = ctx.measureText(tagText).width + 52;
        ctx.fillStyle = "#F1EADB"; roundRect(ctx, M, y - 44, tw, 64, 16); ctx.fill();
        ctx.fillStyle = "#06241C"; ctx.fillText(tagText, M + 26, y);
        y += 18;
      }

      if (summary) {
        y += 56;
        ctx.fillStyle = "#1B211E";
        fit(summary, 600, 40, 26, I, maxW);
        ctx.fillText(summary, M, y);
      }

      // Bottom bar: Pamoni P-mark on the left, clean auto-fitted link beside it (never overlaps, no trailing slash)
      ctx.fillStyle = "#0B3B2E"; ctx.fillRect(0, footTop, W, barH);
      var mark = 92, markX = M, markY = footTop + (barH - mark) / 2;
      if (logo) {
        ctx.save(); roundRect(ctx, markX, markY, mark, mark, 22); ctx.clip();
        ctx.drawImage(logo, markX, markY, mark, mark); ctx.restore();
        ctx.strokeStyle = "rgba(251,247,238,.22)"; ctx.lineWidth = 2;
        roundRect(ctx, markX + 1, markY + 1, mark - 2, mark - 2, 21); ctx.stroke();
      }
      var link = cleanGroupLink(slug).replace(/^https?:\/\//, "");
      var linkX = logo ? markX + mark + 28 : markX;
      fit(link, 800, 58, 28, J, W - M - linkX);
      ctx.fillStyle = "#F8CF63"; ctx.textBaseline = "middle";
      ctx.fillText(link, linkX, footTop + barH / 2 + 2);
      ctx.textBaseline = "alphabetic";
      return canvas;
    });
  }
  function canvasBlob(canvas) {
    return new Promise(function (resolve) {
      if (canvas.toBlob) canvas.toBlob(function (b) { resolve(b); }, "image/jpeg", 0.9);
      else resolve(null);
    });
  }

  /* ---------- Rendering ---------- */
  var state = { slug: "", filter: "owing", statusBlob: null, statusFile: null };

  function currentGroup() {
    var slug = param("group").toLowerCase();
    if (!slug || !document.body.classList.contains("single-group-mode")) return null;
    for (var i = 0; i < groups.length; i++) if (slugOf(groups[i]) === slug) return groups[i];
    return null;
  }

  function setNoIndex(on) {
    var meta = document.querySelector('meta[name="robots"]');
    if (meta) meta.setAttribute("content", on ? "noindex, nofollow" : "index, follow");
  }

  function render() {
    var old = document.getElementById("pt-root");
    if (old) old.parentNode.removeChild(old);
    var oldShare = document.getElementById("pt-status-share");
    if (oldShare) oldShare.parentNode.removeChild(oldShare);
    var g = currentGroup();
    if (!g) {
      var pv = param("group").toLowerCase();
      var isPreview = Array.isArray(window.PREVIEW_GROUPS) && window.PREVIEW_GROUPS.some(function (x) { return x && slugOf(x) === pv; }) && document.body.classList.contains("single-group-mode");
      setNoIndex(isPreview); document.body.classList.remove("pt-organizer-mode"); return;
    }
    var slug = slugOf(g);
    state.slug = slug;
    var listing = holder.querySelector(".listing");

    // Join this group: the existing WhatsApp button on the group page.
    // Layout: Join full width, then Share link and Share to Status side by side.
    if (listing && g.whatsapp && g.open !== false) {
      var cta = listing.querySelector(".action-row .cta-btn[data-wa]");
      if (cta) {
        var last = cta.childNodes[cta.childNodes.length - 1];
        if (g.isSeller) {
          if (last && last.nodeType === 3) last.nodeValue = "Message on WhatsApp";
          cta.setAttribute("aria-label", "Message " + g.name + " on WhatsApp");
        } else {
          if (last && last.nodeType === 3) last.nodeValue = "Join this group";
          cta.setAttribute("aria-label", "Join this group on WhatsApp");
        }
      }
      var row = listing.querySelector(".action-row");
      if (row && row.parentNode) {
        row.classList.add("has-status");
        var shareBtn = row.querySelector(".share-btn[data-share]");
        if (shareBtn) {
          var sl = shareBtn.querySelector("span");
          if (sl) sl.textContent = "Share link";
          shareBtn.setAttribute("aria-label", "Share link to this page");
        }
        var block = wrap(statusShareHTML(g, slug));
        var statusBtn = block.querySelector(".pt-status-btn");
        if (statusBtn) row.appendChild(statusBtn);
        row.parentNode.insertBefore(block, row.nextSibling);
      }
    }

    var t = trackerFor(slug);
    var key = param("o");
    var isOrganizer = !!(t && key && t.organizerKeyHash && organizerHash === t.organizerKeyHash);
    setNoIndex(isOrganizer);
    document.body.classList.toggle("pt-organizer-mode", isOrganizer);
    if (!t) return;

    var root = document.createElement("div");
    root.id = "pt-root";
    root.className = "pt-root";
    if (isOrganizer) {
      state.filter = "owing";
      root.innerHTML = organizerHTML(g, t, slug);
      applyWidths(root);
    } else {
      root.innerHTML = selfCheckHTML(g, t, slug);
    }
    var card = holder.querySelector(".listing");
    if (card && card.parentNode === holder) {
      if (isOrganizer) holder.insertBefore(root, card);
      else holder.insertBefore(root, card.nextSibling);
    } else holder.appendChild(root);
    if (isOrganizer && card) {
      var toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "pt-btn pt-btn-outline pt-listing-toggle";
      toggle.setAttribute("data-pt-listing", "");
      toggle.setAttribute("aria-expanded", "false");
      toggle.innerHTML = "<span>Show group page</span>";
      holder.insertBefore(toggle, card);
      card.hidden = true;
    }
    if (isOrganizer) refreshRows(g, t);
  }
  function wrap(html) {
    var d = document.createElement("div");
    d.innerHTML = html;
    return d.firstChild;
  }
  function applyWidths(root) {
    root.querySelectorAll("[data-pt-width]").forEach(function (el) { el.style.width = el.getAttribute("data-pt-width"); });
  }
  function refreshRows(g, t) {
    var rows = document.getElementById("pt-rows");
    if (!rows) return;
    var r = rowsHTML(g, t, state.filter);
    rows.innerHTML = r.html;
    applyWidths(rows);
    document.getElementById("pt-rows-empty").hidden = !r.empty;
  }

  var organizerHash = "";
  var suppliedKey = param("o");
  if (suppliedKey && window.crypto && window.crypto.subtle) {
    window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(suppliedKey)).then(function (buf) {
      organizerHash = Array.prototype.map.call(new Uint8Array(buf), function (b) { return b.toString(16).padStart(2, "0"); }).join("");
      scheduleRender();
    }).catch(function () {});
  }

  var scheduled = false;
  function scheduleRender() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(function () { scheduled = false; render(); }, 0);
  }
  // Re-render only when app.js swaps the group card, not when our own blocks are added or removed
  new MutationObserver(function (muts) {
    for (var i = 0; i < muts.length; i++) {
      var nodes = [].slice.call(muts[i].addedNodes).concat([].slice.call(muts[i].removedNodes));
      for (var j = 0; j < nodes.length; j++) {
        var n = nodes[j];
        if (n.nodeType === 1 && (n.classList.contains("listing") || n.querySelector(".listing"))) { scheduleRender(); return; }
      }
    }
  }).observe(holder, { childList: true });
  window.addEventListener("popstate", scheduleRender);
  render();

  /* ---------- Actions ---------- */
  function openWhatsAppShare(text) {
    var url = "https://wa.me/?text=" + encodeURIComponent(text);
    var w = window.open(url, "_blank");
    if (w) { try { w.opener = null; } catch (e) {} return true; }
    location.href = url;
    return true;
  }

  document.addEventListener("click", function (e) {
    var el = e.target.closest ? e.target.closest("[data-pt-status],[data-pt-summary],[data-pt-remind],[data-pt-member-link],[data-pt-copy-link],[data-pt-filter],[data-pt-pick],[data-pt-listing]") : null;
    if (!el) return;
    var g = currentGroup();
    if (!g) return;
    var slug = slugOf(g);
    var t = trackerFor(slug);

    if (el.hasAttribute("data-pt-status")) {
      var act = el.getAttribute("data-pt-status");
      var panel = document.getElementById("pt-status-panel");
      if (act === "open") {
        var open = panel.hidden;
        panel.hidden = !open;
        el.setAttribute("aria-expanded", open ? "true" : "false");
        if (open) track("status_share_open", { group_slug: slug });
        if (open && !state.statusBlob) {
          buildStatusImage(g, slug).then(function (canvas) {
            return canvasBlob(canvas).then(function (blob) {
              if (!blob) return;
              state.statusBlob = blob;
              var url = URL.createObjectURL(blob);
              var img = document.getElementById("pt-status-img");
              if (img) { img.width = canvas.width; img.height = canvas.height; img.src = url; img.hidden = false; }
              var dl = document.getElementById("pt-status-download");
              if (dl) { dl.href = url; dl.hidden = false; }
              try { state.statusFile = new File([blob], slug + "-pamoni-status.jpg", { type: "image/jpeg" }); } catch (err) { state.statusFile = null; }
            });
          });
        }
        return;
      }
      if (act === "text") {
        copyText(statusText(g, slug), "Copied. Paste it on your Status.");
        track("status_share_text", { group_slug: slug });
        return;
      }
      if (act === "image") {
        track("status_share_image", { group_slug: slug });
        var file = state.statusFile;
        if (file && navigator.canShare && navigator.share && navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], text: statusText(g, slug) }).catch(function () {});
        } else {
          var dl2 = document.getElementById("pt-status-download");
          if (dl2 && dl2.href) { dl2.click(); toast("Picture saved. Post it on your Status."); }
          else toast("The picture is still loading. Try again in a moment.");
        }
        return;
      }
    }

    if (!t) return;

    if (el.hasAttribute("data-pt-summary")) {
      var text = summaryText(g, t);
      if (el.getAttribute("data-pt-summary") === "copy") copyText(text, "Summary copied. Paste it in your group.");
      else { copyText(text, "Summary copied and opening WhatsApp."); openWhatsAppShare(text); }
      track("weekly_summary_share", { group_slug: slug, method: el.getAttribute("data-pt-summary") });
      return;
    }
    if (el.hasAttribute("data-pt-remind")) {
      var m = memberById(t, el.getAttribute("data-pt-remind"));
      if (!m) return;
      var msg = reminderText(g, t, m);
      copyText(msg, "Reminder copied. Pick " + firstName(m) + "'s chat on WhatsApp.");
      openWhatsAppShare(msg);
      flash(el, "Opened");
      track("whatsapp_click", { group_slug: slug, group_name: g.name || "", link_type: "payment_reminder", view_mode: "organizer" });
      return;
    }
    if (el.hasAttribute("data-pt-member-link")) {
      var mm = memberById(t, el.getAttribute("data-pt-member-link"));
      if (mm) copyText(memberLink(slug, mm.id), "Link for " + firstName(mm) + " copied.");
      track("member_link_copy", { group_slug: slug, source: "organizer" });
      return;
    }
    if (el.hasAttribute("data-pt-copy-link")) {
      copyText(memberLink(slug, el.getAttribute("data-pt-copy-link")), "Your link is copied. Save it somewhere safe.");
      track("member_link_copy", { group_slug: slug, source: "member" });
      return;
    }
    if (el.hasAttribute("data-pt-listing")) {
      var lc = holder.querySelector(".listing");
      if (lc) {
        lc.hidden = !lc.hidden;
        el.setAttribute("aria-expanded", lc.hidden ? "false" : "true");
        el.querySelector("span").textContent = lc.hidden ? "Show group page" : "Hide group page";
      }
      return;
    }
    if (el.hasAttribute("data-pt-filter")) {
      state.filter = el.getAttribute("data-pt-filter");
      document.querySelectorAll("[data-pt-filter]").forEach(function (b) { b.setAttribute("aria-pressed", b === el ? "true" : "false"); });
      refreshRows(g, t);
      return;
    }
    if (el.hasAttribute("data-pt-pick")) {
      var pm = memberById(t, el.getAttribute("data-pt-pick"));
      var slot = document.getElementById("pt-record-slot");
      if (pm && slot) { slot.innerHTML = recordHTML(g, t, pm, { personalLink: true }); track("member_self_check", { group_slug: slug, source: "pick" }); }
      return;
    }
  });

  document.addEventListener("input", function (e) {
    if (!e.target || e.target.id !== "pt-search") return;
    var g = currentGroup();
    var t = g ? trackerFor(slugOf(g)) : null;
    var results = document.getElementById("pt-results");
    var slot = document.getElementById("pt-record-slot");
    if (!t || !results || !slot) return;
    var q = e.target.value;
    if (!q.trim()) { results.innerHTML = ""; return; }
    var hits = findMember(t, q);
    if (!hits.length) {
      results.innerHTML = '<p class="pt-nomatch">No member found with that name. Check the spelling, or ask ' + esc(g.name) + " on WhatsApp.</p>";
      return;
    }
    if (hits.length === 1) {
      results.innerHTML = "";
      slot.innerHTML = recordHTML(g, t, hits[0], { personalLink: true });
      track("member_self_check", { group_slug: slugOf(g), source: "search" });
      return;
    }
    results.innerHTML = '<p class="pt-pick-label">More than one member matches. Tap your name:</p><div class="pt-picks">' + hits.slice(0, 8).map(function (m) {
      var c = memberCalc(g, t, m);
      return '<button type="button" class="pt-pick" data-pt-pick="' + esc(m.id) + '">' + esc(m.name) + (c.plan ? ' <span>(' + esc(c.plan.name) + ")</span>" : "") + "</button>";
    }).join("") + "</div>";
  });
})();
