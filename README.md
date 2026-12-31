# Pamoni site (usepamoni.com)

Static site on GitHub Pages, deployed from `main`.

## Build

After any change to `data/groups.js`, `data/prices.js` or `index.html`, rebuild the generated pages:

```
node scripts/build-group-pages.js
```

This writes:
- `/<slug>/index.html` for every live and preview group (full pages with their own title, share image and canonical)
- `/prices/index.html` and `/prices/<city>/index.html` (Lagos, Abuja, Port Harcourt)
- `sitemap.xml` (live, indexable pages only) and `robots.txt`

Group pages are copies of `index.html`, so rebuild after editing the home page too.

## Private previews

Preview source data is stored outside the repository in /workspace/group-buy-pilot/preview-data/previews.js.
On another build machine, use the gitignored .private/previews.js, or set PAMONI_PREVIEW_FILE to a private file.
Add a preview there with preview: true and no slug. The build saves a stable, unguessable path such as /p/name-a1b2c3/.
Each preview embeds only its own listing, is noindex and is excluded from the sitemap. Anyone who has the link can open it, so send it only to that Organizer.

Existing previews keep the links already shared with their Organizers.
After approval, copy the record into LIVE_GROUPS, set a clean public slug, and remove preview, legacyPreview and randomPreview.
Remove the record from private preview storage, rebuild, and delete the old preview folder.

## Daily prices (data/prices.js)

`data/prices.js` holds one line per price. To add today's prices:

1. Copy one example line from the comment at the top of the file and paste it inside `prices: [ ]`. Remove the `//` at the start.
2. Fill in the fields:
   - `city`: `"lagos"`, `"abuja"`, `"port-harcourt"`, `"benin-city"`, `"calabar"` or `"uyo"`
   - `item`: for example `"Tomatoes"`, `"Rice"`
   - `unit`: how it is sold, for example `"basket"`, `"50kg bag"`, `"paint bucket"`
   - `market`: optional, for example `"Mile 12"`
   - `low` and `high`: price in naira, numbers only (`45000`). For one price, use the same number twice.
   - `seller`: the seller or market runner who sent the price
   - `whatsapp`: optional, the seller's WhatsApp number so buyers can message them
   - `sellerSlug`: optional, the seller's page name on Pamoni if listed
   - `date`: the day the price was sent, `YYYY-MM-DD`
3. Run `node scripts/build-group-pages.js`, then commit and push.

Example:

```
prices: [
  { city: "lagos", item: "Tomatoes", unit: "basket", market: "Mile 12", low: 45000, high: 50000, seller: "Seller name", whatsapp: "08000000000", date: "2026-12-29" },
]
```

What the site does with the data:
- Shows only the newest price for each item, unit and seller in a city.
- Hides prices older than 7 days (`staleDays`).
- A city with no current prices shows "Prices are coming in. Sellers here send them each morning." with WhatsApp and form links for sellers.
- A city page is open to Google and listed in the sitemap only when 3 or more different sellers have current prices (`minSellersToIndex`). Until then it is noindex.
- The home page prices block appears only when a city has current prices.
- Never add sample or made up prices.

## Analytics

Every page loads analytics.js, which sends cookieless counts from usepamoni.com to GoatCounter (https://samuelj.goatcounter.com). Page visits appear as /pamoni/annies, and taps as wa-tap/annies, share/annies, status-open/annies, status-picture/annies and status-copy/annies. Events contain no phone numbers, contact links or query strings. The owner's ?me= link, automated browsers, Do Not Track, Global Privacy Control, private previews and the test Worker address are excluded.

This GoatCounter account is shared with Sam's portfolio. To use a separate GoatCounter site, change SITE in analytics.js and the analytics host in scripts/build-group-pages.js and scripts/build-cloudflare.js, then rebuild.

## Cloudflare

Prepare a separate Workers deployment with node scripts/build-cloudflare.js.
Set the public Turnstile site key and staging host in cloudflare/config.json first.
Use --prepare only to build before those settings exist; protected forms remain blocked until Turnstile is configured.
The output is ../pamoni-cloudflare/. Store TURNSTILE_SECRET only as a Cloudflare Worker secret.
Deploy with npx wrangler deploy --config ../pamoni-cloudflare/wrangler.json.
GitHub Pages continues to use the original files until the domain is moved.
