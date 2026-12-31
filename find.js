(function () {
  "use strict";
  var root = document.body.getAttribute("data-root") || "../";
  var D = window.PamoniDirectory;
  var $ = function (id) { return document.getElementById(id); };
  var results = $("pl-results");
  if (!D || !Array.isArray(window.PAMONI_DIRECTORY)) {
    results.setAttribute("aria-busy", "false");
    results.innerHTML = '<div class="pl-empty"><h2>Could not load sellers and groups</h2><p>Check your internet connection and try again.</p><button type="button" class="btn btn-gold" id="pl-retry">Try again</button></div>';
    $("pl-retry").addEventListener("click", function () { location.reload(); });
    var controls = $("pl-controls");
    if (controls) controls.hidden = true;
    return;
  }
  var esc = D.esc;

  var esc = D.esc;
  var all = D.live(window.PAMONI_DIRECTORY);
  var input = $("pl-search"), statePicker = $("pl-state"), verifiedToggle = $("pl-verified"), clearButton = $("pl-count-clear");
  var state = { q: "", state: "All", type: "all", verified: false };
  var limit = 12;
  var suggestions = [];

  function canonical(s) {
    if (!s || s.toLowerCase() === "all") return "All";
    var known = D.states.concat(["Nationwide"]);
    all.forEach(function (g) { known = known.concat(D.locations(g)); });
    for (var i = 0; i < known.length; i++) if (known[i].toLowerCase() === s.trim().toLowerCase()) return known[i];
    return s.trim().slice(0, 60);
  }
  function readURL() {
    var p = new URLSearchParams(location.search);
    state.q = p.get("q") || "";
    state.state = canonical(p.get("state") || p.get("loc") || "");
    var t = p.get("type");
    state.type = t === "groups" || t === "sellers" ? t : "all";
    state.verified = p.get("verified") === "1";
    input.value = state.q;
    limit = 12;
  }
  function writeURL(push) {
    var p = new URLSearchParams(location.search);
    p.delete("loc");
    [["type", state.type === "all" ? "" : state.type], ["verified", state.verified ? "1" : ""], ["state", state.state === "All" ? "" : state.state.toLowerCase()], ["q", state.q.trim()]].forEach(function (pair) {
      if (pair[1]) p.set(pair[0], pair[1]); else p.delete(pair[0]);
    });
    var qs = p.toString();
    try { history[push ? "pushState" : "replaceState"](history.state, "", location.pathname + (qs ? "?" + qs : "") + location.hash); } catch (e) {}
  }
  var optionsHTML = null;
  function renderControls() {
    var seen = Object.create(null);
    all.forEach(function (g) {
      D.locations(g).forEach(function (l) { if (l !== "Nationwide") seen[l] = true; });
    });
    var opts = Object.keys(seen).sort(function (a, b) { return a.localeCompare(b); });
    /* Keep an older shared link readable even if that state no longer has listings. */
    if (state.state !== "All" && state.state !== "Nationwide" && opts.indexOf(state.state) === -1) opts.push(state.state);
    opts.push("Nationwide");
    var html = ["All"].concat(opts).map(function (s) {
      return '<option value="' + esc(s) + '">' + esc(s === "All" ? "All states" : s) + '</option>';
    }).join("");
    if (html !== optionsHTML) {
      statePicker.innerHTML = html;
      optionsHTML = html;
    }
    statePicker.value = state.state;
    statePicker.parentNode.classList.toggle("is-active", state.state !== "All");
    verifiedToggle.setAttribute("aria-pressed", String(state.verified));
    Array.prototype.forEach.call(document.querySelectorAll("[data-type]"), function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-type") === state.type));
    });
  }
  function query(s) {
    return D.rank(all.filter(function (g) {
      if (!D.inState(g, s.state)) return false;
      if (s.type === "sellers" && !g.isSeller) return false;
      if (s.type === "groups" && g.isSeller) return false;
      if (s.verified && g.verified === false) return false;
      return D.search(g, s.q);
    }), s.state);
  }
  function filtered() { return query(state); }
  function noun(s, n) {
    if (s.type === "sellers") return n === 1 ? "seller" : "sellers";
    if (s.type === "groups") return n === 1 ? "group" : "groups";
    return n === 1 ? "result" : "results";
  }
  function where(s) {
    if (s.state === "All") return "";
    return s.state === "Nationwide" ? " with nationwide delivery" : " in " + s.state;
  }
  function describe(s, n) {
    return n + " " + (s.verified ? "verified " : "") + noun(s, n) + where(s);
  }
  function isClear(s) {
    return !s.q.trim() && s.state === "All" && s.type === "all" && !s.verified;
  }
  function findSuggestions() {
    var active = [];
    if (state.verified) active.push("verified");
    if (state.type !== "all") active.push("type");
    if (state.state !== "All") active.push("state");
    if (state.q.trim()) active.push("q");
    var candidates = [];
    for (var mask = 1; mask < (1 << active.length); mask++) {
      var next = { q: state.q, state: state.state, type: state.type, verified: state.verified };
      var removed = [];
      active.forEach(function (key, i) {
        if (mask & (1 << i)) {
          removed.push(key);
          next[key] = key === "verified" ? false : key === "state" ? "All" : key === "type" ? "all" : "";
        }
      });
      if (removed.length === 1 && removed[0] === "type") {
        next.type = state.type === "groups" ? "sellers" : "groups";
      }
      var count = query(next).length;
      if (!count) continue;
      var weights = { verified: 1, type: 2, state: 3, q: 5 };
      var score = removed.reduce(function (sum, key) { return sum + weights[key]; }, 0);
      var label;
      if (removed.length === 1 && removed[0] === "verified") label = "Turn off Verified";
      else if (removed.indexOf("state") !== -1 && next.type !== "all" && !next.q.trim()) {
        label = "See all " + (next.verified ? "verified " : "") + next.type;
      } else {
        label = "See " + describe(next, count);
        if (next.q.trim()) label += removed.indexOf("state") !== -1 ? " in all states" : " for your search";
      }
      candidates.push({ next: next, label: label, count: count, removed: removed, score: score });
    }
    candidates.sort(function (a, b) { return a.removed.length - b.removed.length || a.score - b.score; });
    var chosen = [];
    candidates.forEach(function (c) {
      if (isClear(c.next)) return;
      if (chosen.length && (c.removed.length > chosen[0].removed.length || c.removed.length > 1)) return;
      if (chosen.some(function (x) { return x.label === c.label; })) return;
      if (chosen.length < 2) chosen.push(c);
    });
    return chosen;
  }
  function focusResults() {
    var first = results.querySelector(".pl-row");
    if (first) first.focus({ preventScroll: true });
    else input.focus();
  }
  function render() {
    renderControls();
    var list = filtered();
    var shown = list.slice(0, limit);
    results.setAttribute("aria-busy", "false");
    var count = $("pl-count");
    count.textContent = describe(state, list.length);
    count.classList.toggle("pl-count-empty", !list.length);
    clearButton.hidden = isClear(state);
    suggestions = [];
    if (!list.length) {
      suggestions = findSuggestions();
      var q = state.q.trim();
      var what = state.type === "all"
        ? (state.verified ? "verified results" : "sellers and groups")
        : (state.verified ? "verified " : "") + state.type;
      var title = q ? "No results for “" + q + "”" : "No " + what + where(state) + " yet";
      var html = '<div class="pl-empty"><h2>' + esc(title) + '</h2>';
      var primary = suggestions[0];
      if (primary && primary.removed.length === 1 && primary.removed[0] === "verified") {
        html += '<p class="pl-empty-copy">' + 'With Verified off, you’ll see ' + esc(describe(primary.next, primary.count)) + '.</p>';
      } else if (q && !primary) {
        html += '<p class="pl-empty-copy">Try another name or food item.</p>';
      }
      html += '<div class="pl-empty-actions">';
      suggestions.forEach(function (s, i) {
        html += '<button type="button" class="btn ' + (i === 0 ? "btn-pine" : "btn-outline") + '" data-suggest="' + i + '">' + esc(s.label) + '</button>';
      });
      if (!isClear(state)) {
        html += '<button type="button" class="' + (suggestions.length ? "pl-clear" : "btn btn-pine") + '" data-clear>Clear filters</button>';
      }
      html += '</div><p class="pl-tell"><span>Know one? <a href="' + root + '#list-group">Tell us</a></span></p></div>';
      results.innerHTML = html;
      return;
    }
    var out = D.list(shown, root);
    if (shown.length < list.length) {
      out += '<div class="pl-more"><button type="button" class="btn btn-outline" id="pl-more">Show more</button><p>Showing ' + shown.length + ' of ' + list.length + '</p></div>';
    }
    results.innerHTML = out;
  }
  function changed() { limit = 12; writeURL(true); render(); }
  input.addEventListener("input", function () {
    state.q = input.value; limit = 12; writeURL(false); render();
  });
  $("pl-form").addEventListener("submit", function (e) {
    e.preventDefault(); state.q = input.value; limit = 12; writeURL(false); render(); input.blur();
  });
  statePicker.addEventListener("change", function () {
    state.state = canonical(statePicker.value); changed();
  });
  verifiedToggle.addEventListener("click", function () {
    state.verified = !state.verified; changed();
  });
  document.querySelector(".pl-switch").addEventListener("click", function (e) {
    var b = e.target.closest("[data-type]");
    if (!b) return;
    var t = b.getAttribute("data-type");
    var resetVerified = t === "all" && state.verified;
    if (t === state.type && !resetVerified) return;
    state.type = t;
    if (t === "all") state.verified = false;
    changed();
  });
  function clearFilters() {
    state = { q: "", state: "All", type: "all", verified: false };
    input.value = "";
    limit = 12;
    render();
    try { history.pushState(history.state, "", location.pathname + location.hash); } catch (e) {}
    focusResults();
  }
  clearButton.addEventListener("click", clearFilters);
  results.addEventListener("click", function (e) {
    var suggestion = e.target.closest("[data-suggest]");
    if (suggestion) {
      var chosen = suggestions[Number(suggestion.getAttribute("data-suggest"))];
      if (!chosen) return;
      state = { q: chosen.next.q, state: chosen.next.state, type: chosen.next.type, verified: chosen.next.verified };
      input.value = state.q;
      changed();
      focusResults();
      return;
    }
    if (e.target.closest("[data-clear]")) {
      clearFilters();
      return;
    }
    if (e.target.closest("#pl-more")) {
      var firstNew = limit;
      limit += 12;
      render();
      var link = results.querySelectorAll(".pl-row")[firstNew];
      if (link) link.focus({ preventScroll: false });
    }
  });
  window.addEventListener("popstate", function () { readURL(); render(); });
  readURL();
  render();
})();
