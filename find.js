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
  var all = D.live(window.PAMONI_DIRECTORY);
  var input = $("pl-search"), chips = $("pl-states"), other = $("pl-other");
  var state = { q: "", state: "All", type: "all" };
  var limit = 12;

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
    input.value = state.q;
    limit = 12;
  }
  function writeURL(push) {
    var p = new URLSearchParams(location.search);
    p.delete("loc");
    [["q", state.q.trim()], ["state", state.state === "All" ? "" : state.state], ["type", state.type === "all" ? "" : state.type]].forEach(function (pair) {
      if (pair[1]) p.set(pair[0], pair[1]); else p.delete(pair[0]);
    });
    var qs = p.toString();
    try { history[push ? "pushState" : "replaceState"](history.state, "", location.pathname + (qs ? "?" + qs : "")); } catch (e) {}
  }
  function renderControls() {
    var seen = {};
    all.forEach(function (g) { D.locations(g).forEach(function (l) { seen[l] = true; }); });
    var opts = Object.keys(seen).sort(function (a, b) { return a.localeCompare(b); });
    if (state.state !== "All" && state.state !== "Nationwide" && opts.indexOf(state.state) === -1) opts.push(state.state);
    if (all.some(function (g) { return D.inState(g, "Nationwide"); }) || state.state === "Nationwide") opts.push("Nationwide");
    var active = document.activeElement && document.activeElement.hasAttribute("data-state") ? document.activeElement.getAttribute("data-state") : null;
    chips.innerHTML = ["All"].concat(opts).map(function (s) {
      return '<button type="button" class="pl-chip" data-state="' + esc(s) + '" aria-pressed="' + (state.state === s) + '">' + esc(s === "All" ? "All states" : s) + '</button>';
    }).join("");
    if (active !== null) {
      Array.prototype.forEach.call(chips.querySelectorAll("[data-state]"), function (b) {
        if (b.getAttribute("data-state") === active) b.focus({ preventScroll: true });
      });
    }
    var remaining = D.states.filter(function (s) { return opts.indexOf(s) === -1; });
    other.innerHTML = '<option value="">Other states</option>' + remaining.map(function (s) { return '<option value="' + esc(s) + '">' + esc(s) + '</option>'; }).join("");
    other.hidden = !remaining.length;
    Array.prototype.forEach.call(document.querySelectorAll("[data-type]"), function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-type") === state.type));
    });
  }
  function clear(focusSearch) {
    state = { q: "", state: "All", type: "all" };
    input.value = "";
    limit = 12;
    writeURL(true);
    render();
    if (focusSearch) input.focus();
  }
  function filtered() {
    return D.rank(all.filter(function (g) {
      if (!D.inState(g, state.state)) return false;
      if (state.type === "sellers" && !g.isSeller) return false;
      if (state.type === "groups" && g.isSeller) return false;
      return D.search(g, state.q);
    }), state.state);
  }
  function render() {
    renderControls();
    var list = filtered();
    var shown = list.slice(0, limit);
    results.setAttribute("aria-busy", "false");
    var noun = state.type === "sellers" ? "sellers" : state.type === "groups" ? "groups" : "sellers and groups";
    if (!list.length) {
      $("pl-count").textContent = "0 results";
      var html;
      if (state.q.trim()) {
        html = '<div class="pl-empty"><h2>No results for “' + esc(state.q.trim()) + '”</h2>' +
          '<p>Try another name or food item, or clear your filters.</p>' +
          '<div class="pl-empty-actions"><button type="button" class="btn btn-outline" data-clear>Clear search and filters</button></div>' +
          '<p class="pl-tell">Know one? <a href="' + root + '#list-group">Tell us</a></p></div>';
      } else {
        var where = state.state === "All" ? "" : state.state === "Nationwide" ? " with nationwide delivery" : " in " + esc(state.state);
        html = '<div class="pl-empty"><h2>No ' + noun + where + ' yet</h2>' +
          '<p>Know one? <a href="' + root + '#list-group">Tell us</a></p>' +
          (state.state !== "All" || state.type !== "all" ? '<div class="pl-empty-actions"><button type="button" class="btn btn-outline" data-clear>See all sellers and groups</button></div>' : '') +
          '</div>';
      }
      results.innerHTML = html;
      return;
    }
    $("pl-count").textContent = list.length + (list.length === 1 ? (state.type === "sellers" ? " seller" : state.type === "groups" ? " group" : " result") : " " + (state.type === "all" ? "results" : noun));
    var out = D.list(shown, root);
    if (shown.length < list.length) {
      out += '<div class="pl-more"><button type="button" class="btn btn-outline" id="pl-more">Show more</button><p>Showing ' + shown.length + ' of ' + list.length + '</p></div>';
    }
    results.innerHTML = out;
  }
  input.addEventListener("input", function () {
    state.q = input.value; limit = 12; writeURL(false); render();
  });
  $("pl-form").addEventListener("submit", function (e) {
    e.preventDefault(); state.q = input.value; limit = 12; writeURL(false); render(); input.blur();
  });
  chips.addEventListener("click", function (e) {
    var b = e.target.closest("[data-state]");
    if (!b) return;
    state.state = b.getAttribute("data-state"); limit = 12; writeURL(true); render();
  });
  other.addEventListener("change", function () {
    if (!other.value) return;
    state.state = other.value; limit = 12; writeURL(true); render();
  });
  document.querySelector(".pl-switch").addEventListener("click", function (e) {
    var b = e.target.closest("[data-type]");
    if (!b) return;
    state.type = b.getAttribute("data-type"); limit = 12; writeURL(true); render();
  });
  results.addEventListener("click", function (e) {
    if (e.target.closest("[data-clear]")) { clear(true); return; }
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
