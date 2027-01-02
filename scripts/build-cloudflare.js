
"use strict";
// Creates a separate Cloudflare deployment. The GitHub Pages source keeps its existing forms.
const fs = require("fs");
const path = require("path");
const cp = require("child_process");
const ROOT = path.resolve(__dirname, "..");
const OUT = path.resolve(process.env.PAMONI_CLOUDFLARE_OUT || path.join(ROOT, "..", "pamoni-cloudflare", "dist"));
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, "cloudflare", "config.json"), "utf8"));
if (!cfg.turnstileSiteKey && !process.argv.includes("--prepare")) {
  console.error("Set cloudflare/config.json turnstileSiteKey to the public Turnstile site key first.");
  process.exit(1);
}
if (OUT === ROOT || ROOT.startsWith(OUT + path.sep) || OUT.startsWith(ROOT + path.sep)) throw new Error("Choose an output folder outside the repository.");
cp.execFileSync(process.execPath, [path.join(__dirname, "build-group-pages.js")], { cwd: ROOT, stdio: "inherit" });

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const files = cp.execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "-z"], { cwd: ROOT, encoding: "utf8" }).split("\0").filter(Boolean);
const publicRootFiles = new Set(["404.html","index.html","analytics.js","app.js","contact-email.js","directory-status.js","directory.js","favicon.ico","find.js","llms.txt","prices-view.js","robots.txt","site.webmanifest","sitemap.xml","styles.css","tracker.js"]);
const included = [];
for (const f of [...new Set(files)]) {
  if (!fs.existsSync(path.join(ROOT, f)) || fs.lstatSync(path.join(ROOT, f)).isSymbolicLink()) continue;
  const top = f.split("/")[0];
  const folderPage = /^[a-z0-9-]+(?:\/[a-z0-9-]+)?\/index\.html$/.test(f) && !["scripts","cloudflare","functions","dist"].includes(top);
  if (publicRootFiles.has(f) || top === "assets" || /^data\/(groups|prices|trackers|directory)\.js$/.test(f) || folderPage) {
    fs.mkdirSync(path.dirname(path.join(OUT, f)), { recursive: true });
    fs.copyFileSync(path.join(ROOT, f), path.join(OUT, f));
    included.push(f);
  }
}

for (const f of ["app.js","prices-view.js"]) {
  const p = path.join(OUT, f);
  let s = fs.readFileSync(p, "utf8");
  const re = /fetch\((FORM_ENDPOINT|FORM_URL|"https:\/\/api\.web3forms\.com\/submit"),/g;
  let count = 0;
  s = s.replace(re, function (all, endpoint) { count++; return "pamoniFetch(" + endpoint + ","; });
  if (count !== (f === "app.js" ? 4 : 2)) throw new Error("Unexpected form submission count in " + f + ": " + count);
  const prefix = 'function pamoniFetch(url, options) {\n  if (!window.PamoniForms) return Promise.resolve(new Response(JSON.stringify({success:false}), {status:503,headers:{"Content-Type":"application/json"}}));\n  return window.PamoniForms.submit(url, options);\n}\n';
  fs.writeFileSync(p, prefix + s);
}
fs.copyFileSync(path.join(ROOT, "cloudflare", "forms-client.js"), path.join(OUT, "cloudflare-forms.js"));
fs.appendFileSync(path.join(OUT, "styles.css"), "\n.pamoni-check{margin:16px 0;max-width:100%;min-width:0}\n.pamoni-check-message{margin:0 0 8px;color:#9B1C1C;background:#FFF7F5;padding:8px;border-radius:6px;font-size:.875rem;line-height:1.4}\n.pamoni-send-hint{margin:0 0 8px;color:#3E4C46;font-size:.875rem;line-height:1.4}\n.pamoni-form-error{margin:0 0 10px}\n.pamoni-form-error p{margin:0 0 8px;color:#9B1C1C;font-size:.875rem;line-height:1.4}\n.pamoni-try-again{min-height:44px}\n.pamoni-form-error-actions{display:flex;flex-wrap:wrap;align-items:center;gap:12px}\n.pamoni-error-wa{color:#0B3B2E;font-size:.875rem}\n#claim-foot-form .pamoni-check{margin:8px 0}\n#claim-send-error,#find-send-error,.rv-send-error,#e-step2{display:none!important}\n.btn.pamoni-send-locked:disabled{opacity:.55;cursor:not-allowed}\n#claim-foot-form .pamoni-send-hint,#claim-foot-form .pamoni-form-error{margin-left:0;margin-right:0}\n");

function walk(d, pre="") {
  return fs.readdirSync(d,{withFileTypes:true}).flatMap(e => e.isDirectory() ? walk(path.join(d,e.name),pre+e.name+"/") : [pre+e.name]);
}
const esc = s => String(s).replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;");
const headerLines = [
 "/*",
 "  Strict-Transport-Security: max-age=31536000",
 "  X-Frame-Options: DENY",
 "  X-Content-Type-Options: nosniff",
 "  Referrer-Policy: strict-origin-when-cross-origin",
 "  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), clipboard-write=(self), web-share=(self)",
 ""
];
for (const f of walk(OUT)) {
  if (!f.endsWith(".html")) continue;
  const p = path.join(OUT,f);
  let h = fs.readFileSync(p,"utf8");
  h = h.replace(/\?v=20261231t/g, "?v=20261231cf4");
  if (siteNeedsForms(h)) {
    h = h.replace("</head>", '<script src="/cloudflare-forms.js?v=20261231cf4" data-sitekey="' + esc(cfg.turnstileSiteKey || "") + '" defer><\/script>\n' +
      (h.includes("styles.css") ? "" : '<link rel="stylesheet" href="/styles.css?v=20261231cf4">\n') + "</head>");
  }
  h = h.replace(/(<meta http-equiv="Content-Security-Policy" content=")([^"]*)(")/, function (all,a,csp,b) {
    // Allow only the chosen analytics host for visit and tap counts.
    csp = csp.split(";").map(function (part) {
      var cleaned = part.trim().split(/\s+/).filter(function (v) { return !/google-analytics\.com|googletagmanager\.com|analytics\.google\.com/.test(v); }).join(" ");
      if (/^(connect-src|img-src)(?: |$)/.test(cleaned) && cleaned.split(" ").indexOf("https://pamoni.goatcounter.com") === -1) cleaned += " https://pamoni.goatcounter.com";
      return cleaned;
    }).join("; ");
    csp = csp.replace("script-src ", "script-src https://challenges.cloudflare.com ")
      .replace("frame-src 'none'", "frame-src https://challenges.cloudflare.com")
      .replace("connect-src 'self'", "connect-src 'self' https://challenges.cloudflare.com")
      ;
    return a + csp + b;
  });
  if (f === "privacy/index.html") {
    h = h.replace("</ul>\n      </section>\n\n      <section class=\"legal-section\" id=\"rights\"", 
      '<li><strong>Cloudflare</strong> hosts the website and uses Cloudflare Turnstile to check that forms are sent by people, not bots. It processes data outside Nigeria.</li>\n        </ul>\n      </section>\n\n      <section class="legal-section" id="rights"');
    h = h.replace("<li><strong>GitHub Pages</strong> hosts the website and processes data outside Nigeria.</li>", "");
  }
  fs.writeFileSync(p,h);
  const m = /<meta http-equiv="Content-Security-Policy" content="([^"]*)">/.exec(h);
  if (!m) throw new Error("Missing CSP: " + f);
}
function siteNeedsForms(html) { return /(?:app|prices-view)\.js\?/.test(html); }

// Fail if Cloudflare limits are exceeded.
const rules = headerLines.filter(l => l && !l.startsWith(" ")).length;
if (rules > 100) throw new Error("Too many header rules: " + rules);
for (const l of headerLines) if (l.length > 2000) throw new Error("Header line too long: " + l.slice(0,80));
fs.writeFileSync(path.join(OUT,"_headers"),headerLines.join("\n"));
fs.copyFileSync(path.join(ROOT,"cloudflare","worker.js"),path.join(OUT,"..","worker.js"));

const app = fs.readFileSync(path.join(ROOT,"app.js"),"utf8");
const key = /var WEB3FORMS_KEY = "([^"]+)";/.exec(app);
if (!key) throw new Error("Missing public Web3Forms key");
const staticFiles = walk(OUT).filter(f => !f.endsWith(".html") && !["_headers", "_redirects"].includes(f));
const workerRoutes = ["/*", ...new Set(staticFiles.map(f => f.startsWith("assets/") ? "!/assets/*" : "!/" + f))];
if (workerRoutes.length > 100) throw new Error("Too many Worker routing rules.");
const wrangler = {
  name: cfg.workerName || "pamoni",
  main: "./worker.js",
  compatibility_date: "2026-12-18",
  workers_dev: true,
  preview_urls: false,
  assets: { directory: "./dist", binding: "ASSETS", html_handling: "auto-trailing-slash", not_found_handling: "404-page", run_worker_first: workerRoutes },
  vars: {
    WEB3FORMS_KEY: key[1],
    ALLOWED_HOSTS: ["usepamoni.com","www.usepamoni.com",cfg.stagingHost].filter(Boolean).join(",")
,    TURNSTILE_SITE_KEY: cfg.turnstileSiteKey || ""
  }
};
fs.writeFileSync(path.join(OUT,"..","wrangler.json"),JSON.stringify(wrangler,null,2)+"\n");
console.log("Cloudflare build: " + OUT + " (" + walk(OUT).length + " files, " + rules + " header rules)");
