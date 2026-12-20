(function () {
  "use strict";

  var LOGO = "assets/pamoni-pfp-1-together-p.svg";
  var groups = Array.isArray(window.LIVE_GROUPS) ? window.LIVE_GROUPS : [];
  var example = window.EXAMPLE_GROUP || null;
  var cities = window.PAMONI_CITIES || [];

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function waLink(num) {
    var d = String(num || "").replace(/\D/g, "");
    if (d.charAt(0) === "0") d = "234" + d.slice(1);
    return "https://wa.me/" + d;
  }

  var waIcon = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-3.8-.8L3 21l1.9-4.9A8.4 8.4 0 0 1 12 3.1a8.4 8.4 0 0 1 9 8.4z"/></svg>';

  function cardHTML(g, opts) {
    opts = opts || {};
    var isExample = !!g.example;
    var plans = (g.plans || []).map(function (p) {
      return '<div class="plan"><div class="plan-name">' + esc(p.name) + '</div>' +
        '<div class="plan-price">' + esc(p.monthly) + '<span>/mo</span></div>' +
        '<div class="plan-total">' + esc(p.total) + '</div></div>';
    }).join("");

    var cta;
    if (isExample) {
      cta = '<button class="cta-btn is-demo" type="button" data-scroll="#list-group">See how listing works</button>';
    } else if (g.whatsapp) {
      cta = '<a class="cta-btn" href="' + esc(waLink(g.whatsapp)) + '" target="_blank" rel="noopener">' + waIcon +
        'WhatsApp ' + esc(g.whatsappDisplay || g.whatsapp) + '</a>';
    } else {
      cta = "";
    }

    var statusClass = g.open === false ? " is-closed" : "";
    var loc = g.location || g.city || "";
    if (g.coverage && g.coverage !== g.city && loc.indexOf(g.coverage) === -1) {
      loc += ". Delivers to " + g.coverage;
    }

    return '<article class="listing' + (isExample ? " is-example" : "") + '">' +
      '<div class="listing-bar"><div class="listing-brand"><img src="' + LOGO + '" alt="" width="28" height="28"' + (opts.lazy ? ' loading="lazy"' : '') + '><span>Pamoni</span></div>' +
      '<span class="listing-bar-right">' + (isExample ? "Sample" : "2027 listing") + '</span></div>' +
      '<div class="listing-body">' +
        '<div class="listing-top"><span class="tag">' + esc(g.tag || "Founding Group") + '</span>' +
        '<span class="status' + statusClass + '">' + esc(g.status || "Open for 2027") + '</span></div>' +
        '<h3 class="listing-name">' + esc(g.name) + '</h3>' +
        '<p class="listing-loc">' + esc(loc) + '</p>' +
        '<div class="info-strip">' +
          '<div class="info-item"><div class="info-label">Cycle</div><div class="info-value">' + esc(g.cycle) + '</div></div>' +
          '<div class="info-item"><div class="info-label">Schedule</div><div class="info-value">' + esc(g.schedule) + '</div></div>' +
          '<div class="info-item"><div class="info-label">Distribution</div><div class="info-value">' + esc(g.distribution) + '</div></div>' +
          '<div class="info-item"><div class="info-label">Entry fee</div><div class="info-value">' + esc(g.entry) + '</div></div>' +
        '</div>' +
        '<div class="block-title">Monthly packages</div>' +
        '<div class="plans">' + plans + '</div>' +
        '<div class="details">' +
          '<div><div class="detail-title">Terms</div><p class="detail-copy">' + esc(g.terms) + '</p></div>' +
          '<div><div class="detail-title">Verification</div><p class="detail-copy">' + esc(g.verification) + '</p></div>' +
        '</div>' +
        '<div class="cta-row"><div><div class="cta-title">' + (isExample ? "Your group could be listed here" : "Join " + esc(g.name) + " for 2027") + '</div>' +
        '<div class="cta-sub">' + (isExample ? "Coordinators approve their preview before it goes public." : "Message the coordinator directly for item lists and terms.") + '</div></div>' +
        cta + '</div>' +
        '<p class="listing-foot">Independent coordinator. Payments go directly to the group.</p>' +
      '</div></article>';
  }

  /* Hero showcase */
  var showcase = document.getElementById("hero-showcase");
  if (showcase && example) {
    showcase.innerHTML = cardHTML(groups.length ? groups[0] : example);
  }

  /* Directory */
  var state = { city: "All", q: "" };
  var chipsEl = document.getElementById("city-filters");
  var dirEl = document.getElementById("directory");
  var searchEl = document.getElementById("group-search");

  function renderChips() {
    if (!chipsEl) return;
    var all = ["All"].concat(cities);
    chipsEl.innerHTML = all.map(function (c) {
      var label = c === "All" ? "All cities" : c;
      return '<button class="chip" type="button" data-city="' + esc(c) + '" aria-pressed="' + (state.city === c) + '">' + esc(label) + '</button>';
    }).join("");
  }

  function matches(g) {
    var cityOk = state.city === "All" || g.city === state.city;
    var q = state.q.trim().toLowerCase();
    if (!q) return cityOk;
    var hay = [g.name, g.city, g.location, g.coverage].join(" ").toLowerCase();
    return cityOk && hay.indexOf(q) !== -1;
  }

  function renderDirectory() {
    if (!dirEl) return;
    var live = groups.filter(matches);
    var html = "";
    var exampleShown = example && matches(example);
    if (live.length) {
      html = live.map(function (g) { return cardHTML(g, { lazy: true }); }).join("");
    } else if (!groups.length && exampleShown && state.city === "All" && !state.q.trim()) {
      html = "";
    } else {
      var where = state.city === "All" ? "" : " in " + esc(state.city);
      var filtered = state.city !== "All" || state.q.trim();
      html = '<div class="empty"><h3>' + (groups.length && filtered ? "No groups match" + where + " yet" : "No verified groups listed" + where + " yet") + '</h3>' +
        '<p>' + (groups.length ? "Try another city, or list your group to be first here." : "The first checked 2027 groups will appear here this week.") + '</p>' +
        '<a class="btn btn-pine" href="#list-group">List your 2027 group</a></div>';
    }
    if (exampleShown) {
      html += '<div class="example-block">' + cardHTML(example, { lazy: true }) +
        '<p class="example-note"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg><span>This is a sample layout, not a real group. Example figures only.</span></p></div>';
    }
    dirEl.innerHTML = html;
  }

  if (chipsEl) {
    chipsEl.addEventListener("click", function (e) {
      var b = e.target.closest(".chip");
      if (!b) return;
      state.city = b.getAttribute("data-city");
      renderChips();
      renderDirectory();
      var again = chipsEl.querySelector('[data-city="' + CSS.escape(state.city) + '"]');
      if (again) again.focus({ preventScroll: true });
    });
  }
  if (searchEl) {
    searchEl.addEventListener("input", function () { state.q = searchEl.value; renderDirectory(); });
  }
  renderChips();
  renderDirectory();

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

  /* Tabs */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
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

  /* FAQ accordion */
  document.querySelectorAll(".acc-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var open = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", String(!open));
      var panel = document.getElementById(btn.getAttribute("aria-controls"));
      if (panel) panel.hidden = open;
    });
  });

  /* Application form */
  var form = document.getElementById("apply-form");
  var confirmBox = document.getElementById("confirm");
  var summaryEl = document.getElementById("summary");
  var switchMember = document.getElementById("switch-member");

  function role() {
    var r = form && form.querySelector('input[name="role"]:checked');
    return r ? r.value : "coordinator";
  }
  function setRole(v) {
    if (!form) return;
    var input = form.querySelector('input[name="role"][value="' + v + '"]');
    if (input) input.checked = true;
    document.getElementById("coordinator-fields").hidden = v !== "coordinator";
    document.getElementById("member-fields").hidden = v !== "member";
    document.getElementById("submit-btn").textContent = v === "member" ? "Prepare my waitlist request" : "Prepare my application";
  }
  if (form) {
    form.querySelectorAll('input[name="role"]').forEach(function (r) { r.addEventListener("change", function () { setRole(r.value); }); });
  }
  if (switchMember) {
    switchMember.addEventListener("click", function () {
      setRole("member");
      if (confirmBox && !confirmBox.hidden) { confirmBox.hidden = true; form.hidden = false; }
      var f = document.getElementById("m-name");
      if (f) f.focus();
    });
  }

  function val(id) { var el = document.getElementById(id); return el ? el.value.trim() : ""; }
  function setErr(inputId, errId, msg) {
    var input = document.getElementById(inputId), err = document.getElementById(errId);
    if (!input || !err) return;
    if (msg) { input.setAttribute("aria-invalid", "true"); input.setAttribute("aria-describedby", errId); err.textContent = msg; err.hidden = false; }
    else { input.removeAttribute("aria-invalid"); err.hidden = true; err.textContent = ""; }
  }

  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var lines = [], firstBad = null;
      function check(inputId, errId, msg, ok) { setErr(inputId, errId, ok ? "" : msg); if (!ok && !firstBad) firstBad = document.getElementById(inputId); }

      if (role() === "coordinator") {
        var name = val("f-name"), city = val("f-city"), plans = val("f-plans"), start = val("f-start"), phone = val("f-phone");
        check("f-name", "e-name", "Enter your group or business name.", name.length > 1);
        check("f-city", "e-city", "Enter your city and where you deliver.", city.length > 1);
        check("f-plans", "e-plans", "Add your 2027 plans and amounts.", plans.length > 1);
        check("f-start", "e-start", "Enter your start date.", start.length > 1);
        var digits = phone.replace(/\D/g, "");
        check("f-phone", "e-phone", "Enter a valid WhatsApp number.", digits.length >= 10 && digits.length <= 14);
        lines = ["Pamoni 2027 group listing application", "", "Group: " + name, "City and coverage: " + city, "2027 plans: " + plans, "Start date: " + start, "WhatsApp: " + phone];
      } else {
        var mn = val("m-name"), mc = val("m-city"), mct = val("m-contact");
        check("m-name", "e-mname", "Enter your name.", mn.length > 1);
        check("m-city", "e-mcity", "Enter your city.", mc.length > 1);
        check("m-contact", "e-mcontact", "Enter a WhatsApp number or X handle.", mct.length > 2);
        lines = ["Pamoni member waitlist", "", "Name: " + mn, "City: " + mc, "Contact: " + mct];
      }
      if (firstBad) { firstBad.focus(); return; }

      summaryEl.textContent = lines.join("\n");
      document.getElementById("confirm-title").textContent = role() === "member" ? "Your waitlist request is ready" : "Your application is ready";
      form.hidden = true;
      confirmBox.hidden = false;
      confirmBox.focus();
    });
  }

  var copyBtn = document.getElementById("copy-btn");
  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      var text = summaryEl.textContent;
      function done() { copyBtn.textContent = "Copied"; setTimeout(function () { copyBtn.textContent = "Copy application"; }, 2200); }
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
  var editBtn = document.getElementById("edit-btn");
  if (editBtn) {
    editBtn.addEventListener("click", function () {
      confirmBox.hidden = true; form.hidden = false;
      var first = form.querySelector(role() === "member" ? "#m-name" : "#f-name");
      if (first) first.focus();
    });
  }
})();
