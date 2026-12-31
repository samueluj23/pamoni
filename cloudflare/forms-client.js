/* Cloudflare-only form protection. */
(function () {
  "use strict";
  var config = document.currentScript;
  var sitekey = config ? config.getAttribute("data-sitekey") : "";
  var widgets = new Map();
  var activeForm = null;
  var loading = null;

  function load() {
    if (window.turnstile) return Promise.resolve(window.turnstile);
    if (loading) return loading;
    loading = new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      s.async = true;
      s.onload = function () { window.turnstile ? resolve(window.turnstile) : reject(new Error("Check unavailable")); };
      s.onerror = function () { loading = null; s.remove(); reject(new Error("Check unavailable")); };
      document.head.appendChild(s);
    });
    return loading;
  }

  function eligible(form) {
    return form && form.tagName === "FORM" && form.getAttribute("role") !== "search" && form.id !== "pl-form";
  }
  function visible(el) { return !!el && el.getClientRects().length > 0; }

  function mount(form) {
    if (!eligible(form)) return Promise.reject(new Error("No form"));
    if (widgets.has(form)) return widgets.get(form).ready;
    var box = document.createElement("div");
    box.className = "pamoni-check";
    var message = document.createElement("p");
    message.className = "pamoni-check-message";
    message.setAttribute("role", "status");
    message.hidden = true;
    var holder = document.createElement("div");
    box.appendChild(message);
    box.appendChild(holder);
    var buttons = form.querySelectorAll('button[type="submit"],input[type="submit"],button:not([type])');
    var button = buttons.length ? buttons[buttons.length - 1] : null;
    if (form.id === "apply-form") button = document.getElementById("submit-btn");
    if (button && button.parentNode) button.parentNode.insertBefore(box, button);
    else form.appendChild(box);

    var state = { box: box, holder: holder, message: message, token: "", id: null, waiters: [], failed: false };
    widgets.set(form, state);
    function settle(token, error) {
      state.waiters.splice(0).forEach(function (w) { if (error) w.reject(error); else w.resolve(token); });
    }
    state.settle = settle;
    state.ready = load().then(function (ts) {
      if (!sitekey) throw new Error("Check not configured");
      var width = form.getBoundingClientRect().width;
      state.id = ts.render(holder, {
        sitekey: sitekey,
        action: "pamoni_form",
        theme: "light",
        size: width && width < 300 ? "compact" : "flexible",
        appearance: "always",
        callback: function (token) {
          state.token = token;
          state.failed = false;
          message.hidden = true;
          settle(token);
        },
        "expired-callback": function () { state.token = ""; },
        "error-callback": function () {
          state.token = "";
          message.textContent = "The security check did not finish. Check your connection and try again.";
          message.hidden = false;
          settle("", new Error("Check failed"));
        },
        "timeout-callback": function () {
          state.token = "";
          settle("", new Error("Check timed out"));
        }
      });
      return state;
    });
    state.ready.catch(function () {});
    return state.ready;
  }

  function scan() {
    document.querySelectorAll("form").forEach(function (form) {
      if (eligible(form) && visible(form) && !widgets.has(form)) mount(form).catch(function () {});
    });
    widgets.forEach(function (state, form) {
      if (!form.isConnected) {
        if (state.id !== null && window.turnstile) window.turnstile.remove(state.id);
        widgets.delete(form);
      }
    });
  }

  document.addEventListener("submit", function (e) {
    if (eligible(e.target)) {
      activeForm = e.target;
      mount(activeForm).catch(function () {});
    }
  }, true);

  function getToken(form) {
    return mount(form).then(function (state) {
      if (state.token) return { state: state, token: state.token };
      return new Promise(function (resolve, reject) {
        var timer = setTimeout(function () { reject(new Error("Check timed out")); }, 60000);
        state.waiters.push({
          resolve: function (t) { clearTimeout(timer); resolve({ state: state, token: t }); },
          reject: function (e) { clearTimeout(timer); reject(e); }
        });
        state.box.scrollIntoView({ block: "nearest", behavior: "auto" });
      });
    });
  }

  function reset(state) {
    if (!state) return;
    state.token = "";
    if (state.id !== null && window.turnstile) {
      try { window.turnstile.reset(state.id); } catch (e) {}
    }
  }

  window.PamoniForms = {
    submit: function (url, options) {
      var form = activeForm;
      if (!form) return Promise.resolve(new Response(JSON.stringify({ success: false }), { status: 400, headers: { "Content-Type": "application/json" } }));
      var data = {};
      if (options.body instanceof FormData) {
        options.body.forEach(function (v, k) { data[k] = String(v); });
      } else {
        data = JSON.parse(options.body || "{}");
      }
      delete data.access_key;
      var selected = null;
      return getToken(form).then(function (result) {
        selected = result.state;
        var ctrl = new AbortController();
        var timer = setTimeout(function () { ctrl.abort(); }, 25000);
        return window.fetch("/api/forms", {
          method: "POST",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ data: data, token: result.token }),
          signal: ctrl.signal
        }).finally(function () { clearTimeout(timer); });
      }).catch(function () {
        var s = widgets.get(form);
        if (s) {
          s.message.textContent = "Your message was not sent. Check your connection and try again.";
          s.message.hidden = false;
        }
        return new Response(JSON.stringify({ success: false }), { status: 403, headers: { "Content-Type": "application/json" } });
      }).then(function (response) {
        reset(selected || widgets.get(form));
        return response;
      });
    }
  };

  var queued = false;
  function queue() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; scan(); });
  }
  function start() {
    scan();
    new MutationObserver(function (records) {
      for (var i = 0; i < records.length; i++) {
        var t = records[i].target;
        if (t.nodeType === 1 && t.closest && t.closest(".pamoni-check")) continue;
        queue(); return;
      }
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "class", "open"] });
    document.addEventListener("focusin", function (e) {
      var f = e.target && e.target.closest && e.target.closest("form");
      if (eligible(f)) activeForm = f;
      queue();
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
