/* Builds contact email links only when someone uses them. */
(function () {
  "use strict";
  function prepare(e) {
    var target = e.target;
    if (!target || !target.closest) return;
    var link = target.closest("a[data-email]");
    if (!link) return;
    var address = ["hello", ["usepamoni", "com"].join(".")].join("@");
    var params = [];
    var subject = link.getAttribute("data-email-subject");
    var body = link.getAttribute("data-email-body");
    if (subject !== null) params.push("subject=" + encodeURIComponent(subject));
    if (body !== null) params.push("body=" + encodeURIComponent(body));
    link.setAttribute("href", "mailto:" + address + (params.length ? "?" + params.join("&") : ""));
  }
  ["pointerdown", "click", "auxclick", "contextmenu", "keydown"].forEach(function (type) {
    document.addEventListener(type, prepare, true);
  });
})();
