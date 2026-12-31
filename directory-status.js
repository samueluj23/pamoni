(function () {
  function check() {
    var d = document.getElementById("directory");
    if (!d || d.getAttribute("aria-busy") !== "true") return;
    d.setAttribute("aria-busy", "false");
    d.innerHTML = '<div class="pl-home-list"><div class="pl-empty"><h3>Could not load sellers and groups</h3><p>Check your internet connection and try again.</p><button type="button" class="btn btn-outline">Try again</button></div></div>';
    d.querySelector("button").addEventListener("click", function () { location.reload(); });
  }
  // If the listing data fails to load, the shared app cannot render real results.
  function missing() {
    var d = document.getElementById("directory");
    if (d && !Array.isArray(window.LIVE_GROUPS)) {
      d.setAttribute("aria-busy", "true");
      check();
    }
  }
  var run = function () { check(); missing(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
  else run();
})();
