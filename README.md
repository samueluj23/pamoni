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

Every page loads `analytics.js`, which loads GA4 (G-4ZNG1S0WMS) unless the browser is excluded with the owner's `?me=` link. Outreach links use `?from=wa`, `fb`, `ig`, `x`, `status`, `tt` or `share`.
