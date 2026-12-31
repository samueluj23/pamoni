# Plan: move Pamoni hosting to Cloudflare Pages so the repo can be private

Plan only. Nothing here has been done. Hosting, DNS and repo visibility are unchanged.

1. In Cloudflare (free plan), create a Pages project connected to GitHub repo samueluj23/pamoni, branch main, no build command, output folder "/". Every push to main deploys, same as GitHub Pages today.
2. Check the preview address (pamoni.pages.dev) matches usepamoni.com: home, /mimi, /rewagold, /vee-foodstuffs, /prices, forms, favicon, llms.txt, robots.txt and the 404 page.
3. Add usepamoni.com as a custom domain on the Pages project. If the domain's DNS moves to Cloudflare, Pages sets the records itself. If DNS stays at Spaceship, add a CNAME for the root and www to the pages.dev address, then turn GitHub Pages off.
4. Keep email records (MX, SPF, DKIM for hello@) untouched when changing DNS. Check hello@ still receives mail after the switch.
5. After usepamoni.com serves from Cloudflare Pages and has been checked on phone and desktop, switch samueluj23/pamoni to Private. Free GitHub Pages needs a public repo, so this step comes last.
6. Rollback: turn GitHub Pages back on while the repo is still public, and point DNS back.
