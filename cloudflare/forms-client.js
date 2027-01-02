/* Cloudflare-only form protection. */
(function () {
  "use strict";
  var config = document.currentScript;
  var sitekey = config ? config.getAttribute("data-sitekey") : "";
  var widgets = new Map();
  var activeForm = null;
  var loading = null;
  var REQUEST_MS = 15000;
  var CHECKING_HINT = "Checking you're human\u2026";
  var TICK_HINT = "Tick the box above to send";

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
  function sheetOf(form) { return form && form.closest ? form.closest(".sheet-root") : null; }
  function formOpen(form) {
    if (!form || !form.isConnected) return false;
    var sheet = sheetOf(form);
    if (sheet && sheet.hidden) return false;
    return visible(form);
  }

  function buttonsFor(form) {
    var list = [];
    function add(btn) {
      if (btn && list.indexOf(btn) === -1) list.push(btn);
    }
    form.querySelectorAll('button[type="submit"],input[type="submit"]').forEach(add);
    if (form.id) document.querySelectorAll('button[form="' + form.id + '"],input[form="' + form.id + '"]').forEach(add);
    if (form.id === "apply-form") {
      add(document.getElementById("submit-btn"));
      add(document.getElementById("step2-btn"));
    }
    if (form.id === "claim-form") add(document.getElementById("claim-submit"));
    return list;
  }

  function visibleButton(form) {
    var buttons = buttonsFor(form);
    for (var i = 0; i < buttons.length; i++) if (visible(buttons[i])) return buttons[i];
    return buttons[0] || null;
  }

  function placeBox(form, box) {
    var button = visibleButton(form);
    if (form.id === "claim-form") {
      var foot = document.getElementById("claim-foot-form");
      if (foot) { foot.insertBefore(box, foot.firstChild); return; }
    }
    if (button && button.parentNode && form.contains(button)) button.parentNode.insertBefore(box, button);
    else if (button && button.parentNode) button.parentNode.insertBefore(box, button);
    else form.appendChild(box);
  }

  function setHint(state, text) {
    if (!state || !state.hint) return;
    if (text) state.hint.textContent = text;
  }

  function sync(form) {
    var state = widgets.get(form);
    if (!state) return;
    var ready = !!state.token && !state.sending;
    buttonsFor(form).forEach(function (btn) {
      if (state.sending) return;
      btn.disabled = !ready;
      btn.classList.toggle("pamoni-send-locked", !ready);
      if (!ready) btn.setAttribute("aria-disabled", "true");
      else btn.removeAttribute("aria-disabled");
    });
    if (state.hint) state.hint.hidden = ready || state.sending;
  }

  function focusCheck(state) {
    if (!state) return;
    state.box.scrollIntoView({ block: "center", behavior: "auto" });
    try { state.holder.focus({ preventScroll: true }); } catch (e) { state.holder.focus(); }
  }

  function clearToken(state, hintText) {
    state.token = "";
    if (hintText) setHint(state, hintText);
    sync(state.form);
  }

  function render(state) {
    setHint(state, CHECKING_HINT);
    return load().then(function (ts) {
      if (!sitekey) throw new Error("Check not configured");
      if (state.id !== null) {
        try { ts.remove(state.id); } catch (e) {}
        state.id = null;
      }
      state.holder.innerHTML = "";
      var width = state.box.getBoundingClientRect().width || state.form.getBoundingClientRect().width;
      state.id = ts.render(state.holder, {
        sitekey: sitekey,
        action: "pamoni_form",
        theme: "light",
        size: width && width < 300 ? "compact" : "flexible",
        appearance: "always",
        callback: function (token) {
          state.token = token || "";
          state.message.hidden = true;
          if (state.token) state.error.hidden = true;
          sync(state.form);
        },
        "before-interactive-callback": function () {
          setHint(state, TICK_HINT);
          sync(state.form);
        },
        "expired-callback": function () {
          clearToken(state, CHECKING_HINT);
          state.message.textContent = "The security check expired. Please verify again.";
          state.message.hidden = false;
        },
        "error-callback": function () {
          clearToken(state, CHECKING_HINT);
          state.message.textContent = "The security check did not finish. Try again.";
          state.message.hidden = false;
        },
        "timeout-callback": function () {
          clearToken(state, CHECKING_HINT);
          state.message.textContent = "The security check timed out. Try again.";
          state.message.hidden = false;
        }
      });
      state.renderedOpen = formOpen(state.form);
      return state;
    });
  }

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
    holder.tabIndex = -1;
    holder.setAttribute("aria-label", "Security check");
    box.appendChild(message);
    box.appendChild(holder);

    var hint = document.createElement("p");
    hint.className = "pamoni-send-hint";
    hint.textContent = CHECKING_HINT;

    var error = document.createElement("div");
    error.className = "pamoni-form-error";
    error.setAttribute("role", "alert");
    error.hidden = true;
    var errorText = document.createElement("p");
    var tryAgain = document.createElement("button");
    tryAgain.type = "button";
    tryAgain.className = "btn btn-outline pamoni-try-again";
    tryAgain.textContent = "Try again";
    error.appendChild(errorText);
    var actions = document.createElement("div");
    actions.className = "pamoni-form-error-actions";
    actions.appendChild(tryAgain);
    var sourceWa = document.querySelector("#claim-send-error a[href^='https://wa.me/'], #fallback-wa, a[href^='https://wa.me/']");
    if (sourceWa) {
      var wa = sourceWa.cloneNode(true);
      wa.hidden = false;
      wa.removeAttribute("id");
      wa.className = "pamoni-error-wa";
      wa.textContent = "Message us on WhatsApp";
      actions.appendChild(wa);
    }
    error.appendChild(actions);

    placeBox(form, box);
    if (box.parentNode) {
      box.parentNode.insertBefore(hint, box.nextSibling);
      box.parentNode.insertBefore(error, hint.nextSibling);
    }

    var state = {
      form: form, box: box, holder: holder, message: message, hint: hint,
      error: error, errorText: errorText, token: "", id: null, sending: false,
      renderedOpen: false, sheetWasOpen: formOpen(form)
    };
    widgets.set(form, state);
    tryAgain.addEventListener("click", function () {
      error.hidden = true;
      if (form.id === "apply-form") {
        form.hidden = false;
        var confirmBox = document.getElementById("confirm");
        if (confirmBox && confirmBox.classList.contains("is-fallback")) confirmBox.hidden = true;
      }
      if (!state.token) { focusCheck(state); return; }
      if (form.requestSubmit) form.requestSubmit();
      else form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });
    sync(form);
    state.ready = render(state).catch(function () {
      message.textContent = "The security check could not load. Check your connection and try again.";
      message.hidden = false;
      sync(form);
    });
    return state.ready;
  }

  function resetWidget(state) {
    if (!state) return;
    state.token = "";
    state.sending = false;
    setHint(state, CHECKING_HINT);
    if (state.id !== null && window.turnstile) {
      try { window.turnstile.reset(state.id); } catch (e) {}
    }
    sync(state.form);
  }

  function refreshSheet(form) {
    var state = widgets.get(form);
    var open = formOpen(form);
    if (!state) {
      if (open) mount(form).catch(function () {});
      return;
    }
    if (open && !state.sheetWasOpen) {
      state.error.hidden = true;
      state.message.hidden = true;
      state.token = "";
      state.ready = render(state).catch(function () {});
    } else if (!open && state.sheetWasOpen) {
      resetWidget(state);
    }
    state.sheetWasOpen = open;
    if (open) {
      var button = visibleButton(form);
      if (button && state.box.nextSibling !== button && form.id !== "claim-form" && button.parentNode) {
        button.parentNode.insertBefore(state.box, button);
        button.parentNode.insertBefore(state.hint, state.box.nextSibling);
        button.parentNode.insertBefore(state.error, state.hint.nextSibling);
      }
    }
  }

  function scan() {
    document.querySelectorAll("form").forEach(function (form) {
      if (!eligible(form)) return;
      if (sheetOf(form)) refreshSheet(form);
      else if (formOpen(form) && !widgets.has(form)) mount(form).catch(function () {});
      else if (widgets.has(form)) sync(form);
    });
    widgets.forEach(function (state, form) {
      if (!form.isConnected) {
        if (state.id !== null && window.turnstile) window.turnstile.remove(state.id);
        widgets.delete(form);
      }
    });
  }

  function blockIfNoToken(e) {
    var form = e.target;
    if (!eligible(form)) return;
    activeForm = form;
    var state = widgets.get(form);
    if (!state) {
      e.preventDefault();
      e.stopImmediatePropagation();
      mount(form).then(function () { focusCheck(widgets.get(form)); }).catch(function () {});
      return;
    }
    if (!state.token || state.sending) {
      e.preventDefault();
      e.stopImmediatePropagation();
      focusCheck(state);
      state.hint.hidden = false;
      sync(form);
    }
  }
  document.addEventListener("submit", blockIfNoToken, true);

  function showError(form, kind) {
    var state = widgets.get(form);
    if (!state) return;
    var text = "We could not send your message right now. Try again.";
    if (kind === "network") text = "Could not send. Check your connection and try again.";
    if (kind === "token") text = "The security check was not accepted. Please verify again, then try again.";
    if (kind === "send") text = "We could not send your message right now. Try again.";
    state.errorText.textContent = text;
    state.error.hidden = false;

    if (form.id === "apply-form") {
      var edit = document.getElementById("edit-btn");
      if (edit) edit.textContent = "Try again";
    }
    state.error.scrollIntoView({ block: "nearest", behavior: "auto" });
  }

  window.PamoniForms = {
    submit: function (url, options) {
      var form = activeForm;
      options = options || {};
      if (!form) return Promise.resolve(new Response(JSON.stringify({ success: false }), { status: 400, headers: { "Content-Type": "application/json" } }));
      var state = widgets.get(form);
      if (!state || !state.token) {
        if (state) focusCheck(state);
        return Promise.resolve(new Response(JSON.stringify({ success: false, message: "Please complete the security check." }), { status: 403, headers: { "Content-Type": "application/json" } }));
      }
      var token = state.token;
      state.sending = true;
      state.error.hidden = true;
      var ctrl = new AbortController();
      var timer = setTimeout(function () { ctrl.abort(); }, REQUEST_MS);
      if (options.signal) {
        if (options.signal.aborted) ctrl.abort();
        else options.signal.addEventListener("abort", function () { ctrl.abort(); }, { once: true });
      }

      return window.fetch("/api/forms", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ token: token }),
        signal: ctrl.signal
      }).then(function (verifyRes) {
        return verifyRes.json().catch(function () { return {}; }).then(function (verifyBody) {
          if (!verifyRes.ok || !verifyBody || verifyBody.success !== true) {
            showError(form, verifyRes.status === 403 ? "token" : "send");
            return new Response(JSON.stringify({ success: false, message: verifyBody && verifyBody.message || "Security check failed." }), {
              status: verifyRes.status || 403,
              headers: { "Content-Type": "application/json" }
            });
          }
          var forwardHeaders = options.headers || { "Accept": "application/json" };
          var hasKey = false;
          if (typeof options.body === "string") {
            hasKey = options.body.indexOf("access_key") !== -1;
          } else if (options.body && typeof options.body.get === "function") {
            hasKey = !!options.body.get("access_key");
          }
          if (!hasKey) {
            showError(form, "send");
            return new Response(JSON.stringify({ success: false, message: "Missing form key." }), {
              status: 400,
              headers: { "Content-Type": "application/json" }
            });
          }
          return window.fetch(url || "https://api.web3forms.com/submit", {
            method: options.method || "POST",
            headers: forwardHeaders,
            body: options.body,
            signal: ctrl.signal
          }).then(function (sendRes) {
            return sendRes.json().catch(function () { return null; }).then(function (sendBody) {
              var ok = sendRes.ok && !!sendBody && sendBody.success === true;
              if (!ok) {
                if (typeof console !== "undefined" && console.warn) {
                  console.warn("[PamoniForms] Web3Forms delivery failed:", sendRes.status, sendBody && sendBody.message || "");
                }
                showError(form, "send");
              }
              var outBody = ok
                ? sendBody
                : { success: false, message: (sendBody && sendBody.message) || "Delivery failed." };
              var outStatus = ok ? 200 : (sendRes.status >= 400 ? sendRes.status : 502);
              return new Response(JSON.stringify(outBody), {
                status: outStatus,
                headers: { "Content-Type": "application/json" }
              });
            });
          });
        });
      }).catch(function () {
        showError(form, "network");
        return new Response(JSON.stringify({ success: false, message: "Could not send. Check your connection and try again." }), { status: 503, headers: { "Content-Type": "application/json" } });
      }).then(function (response) {
        clearTimeout(timer);
        resetWidget(state);
        setTimeout(function () { sync(form); }, 0);
        setTimeout(function () { sync(form); }, 60);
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
        if (t.nodeType === 1 && t.closest && t.closest(".pamoni-check, .pamoni-send-hint, .pamoni-form-error")) continue;
        queue();
        return;
      }
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "class", "open"] });
    document.addEventListener("reset", function (e) {
      if (eligible(e.target)) setTimeout(function () { sync(e.target); }, 0);
    });
    document.addEventListener("click", function () {
      setTimeout(function () {
        widgets.forEach(function (state, form) { if (sheetOf(form)) refreshSheet(form); sync(form); });
      }, 0);
    }, true);
    document.addEventListener("focusin", function (e) {
      var f = e.target && e.target.closest && e.target.closest("form");
      if (eligible(f)) activeForm = f;
      queue();
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
