/* Builds contact links only when someone uses them. */
(function () {
  "use strict";
  var FALLBACK = "/privacy/#contact-help";
  var timers = new WeakMap();

  function encode(v) {
    return btoa(String(v == null ? "" : v).split("").reverse().join(""));
  }
  function decode(v) {
    try { return atob(String(v || "")).split("").reverse().join(""); } catch (e) { return ""; }
  }
  function stored(v) {
    v = String(v == null ? "" : v);
    return v.indexOf("enc:") === 0 ? v.slice(4) : encode(v);
  }
  function normalize(a) {
    var href = a.getAttribute("href") || "";
    var start = href.indexOf("#pamoni-wa=");
    if (start === -1) return;
    var value = href.slice(start + 11);
    var at = value.indexOf("&text=");
    a.setAttribute("data-contact", decodeURIComponent(at === -1 ? value : value.slice(0, at)));
    if (at !== -1) a.setAttribute("data-contact-text", decodeURIComponent(value.slice(at + 6)));
    else a.removeAttribute("data-contact-text");
    a.setAttribute("href", FALLBACK);
    clearTimeout(timers.get(a));
    a.removeAttribute("data-contact-saved");
  }
  function scan(root) {
    if (!root) return;
    if (root.nodeType === 1 && root.matches("a[href*='#pamoni-wa=']")) normalize(root);
    if (root.querySelectorAll) Array.prototype.forEach.call(root.querySelectorAll("a[href*='#pamoni-wa=']"), normalize);
  }
  window.PamoniContact = { stored: stored, scan: scan };

  var observer = new MutationObserver(function (records) {
    records.forEach(function (r) {
      if (r.type === "attributes") {
        if (r.target.matches("a")) normalize(r.target);
      } else {
        Array.prototype.forEach.call(r.addedNodes, scan);
      }
    });
  });
  observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["href"] });

  function prepare(e) {
    var target = e.target;
    if (!target || !target.closest) return;
    var email = target.closest("a[data-email]");
    if (email) {
      var address = ["hello", ["usepamoni", "com"].join(".")].join("@");
      var params = [];
      var subject = email.getAttribute("data-email-subject");
      var body = email.getAttribute("data-email-body");
      if (subject !== null) params.push("subject=" + encodeURIComponent(subject));
      if (body !== null) params.push("body=" + encodeURIComponent(body));
      email.setAttribute("href", "mailto:" + address + (params.length ? "?" + params.join("&") : ""));
      return;
    }
    var a = target.closest("a");
    if (!a) return;
    normalize(a);
    if (!a.hasAttribute("data-contact")) return;
    var encoded = a.getAttribute("data-contact");
    a.setAttribute("data-contact-saved", FALLBACK);
    if (a.getAttribute("data-contact-kind") === "tel") {
      a.setAttribute("href", "tel:" + decode(encoded));
    } else {
      var d = decode(encoded).replace(/\D/g, "");
      if (d.charAt(0) === "0") d = "234" + d.slice(1);
      var text = a.getAttribute("data-contact-text");
      a.setAttribute("href", "https://wa.me/" + d + (text ? "?text=" + encodeURIComponent(text) : ""));
    }
    clearTimeout(timers.get(a));
    var opened = a.getAttribute("href");
    timers.set(a, setTimeout(function () {
      if (a.getAttribute("href") === opened) a.setAttribute("href", FALLBACK);
      a.removeAttribute("data-contact-saved");
    }, 1000));
  }
  ["pointerdown", "click", "auxclick", "contextmenu", "keydown"].forEach(function (type) {
    document.addEventListener(type, function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if ((type === "pointerdown" || type === "keydown") && !t.closest("a[data-email]")) return;
      prepare(e);
    }, true);
  });
})();
