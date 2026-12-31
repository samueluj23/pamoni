/*
  Pamoni food prices, one line per price. Used by the city price pages (/prices/lagos/,
  /prices/abuja/, /prices/port-harcourt/, /prices/benin-city/, /prices/calabar/, /prices/uyo/),
  the prices page (/prices/) and the home page block.

  HOW TO ADD TODAY'S PRICES (takes a minute)
  1. Copy one of the example lines in the comment below, paste it inside "prices: [ ]",
     and remove the // at the start.
  2. Fill in the values. Write numbers without commas: 45000, not 45,000.
     If the seller gave one price, put it in both "low" and "high".
  3. Save, then run:  node scripts/build-group-pages.js
  4. Commit and push. The city page updates by itself.

  Example lines (not shown on the site, they are only a guide):
    // { city: "lagos", item: "Tomatoes", unit: "basket", market: "Mile 12", low: 45000, high: 50000, seller: "Seller name", whatsapp: "08000000000", date: "2026-12-29" },
    // { city: "abuja", item: "Rice", unit: "50kg bag", market: "", low: 80000, high: 80000, seller: "Seller name", whatsapp: "08000000000", date: "2026-12-29" },

  Fields
    updateEvery  how often sellers in that city send prices, shown on the city page
    city      "lagos", "abuja", "port-harcourt", "benin-city", "calabar" or "uyo" (see cities below)
    item      what is sold, for example "Tomatoes", "Rice", "Chicken"
    unit      how it is sold, for example "basket", "50kg bag", "paint bucket", "kg"
    market    optional. Where the price is from, for example "Mile 12"
    low       lowest price in naira, numbers only
    high      highest price in naira, numbers only. Same as low for a single price.
    seller    the seller or market runner who sent the price
    whatsapp  optional. The seller's WhatsApp number, so buyers can message them.
    sellerSlug optional. The seller's page name on Pamoni, if they are listed (for example "mimi").
              When set, the seller is credited as "Price source" with a link to their page.
    source    optional. "organizer" (a founding Organizer sent Saturday prices), "flyer" (taken from the
              seller's public flyer, shown as "from their flyer") or "buyer" (a shopper's "What did you pay today?" report).
    date      the day the price was sent, as YYYY-MM-DD
    category  optional. One of the nine category names, for grouping later.

  Rules the site follows
    Only the newest date for each item, unit and seller in a city is shown.
    Prices are grouped by item and unit into one range (lowest to highest reported) with the report count.
    The trend arrow compares this week's middle price with last week's (reports 8 to 14 days old), so keep old lines.
    A price older than 7 days is hidden. If every price in a city is older than 7 days,
    the city page shows "Prices are coming in" again.
    A city page is open to Google (and listed in the sitemap) only when 3 or more different
    sellers have sent prices in the last 7 days. Until then it stays noindex.
    Never add sample or made up prices.
*/
window.PAMONI_PRICES = {
  cities: [
    { slug: "lagos", name: "Lagos", state: "Lagos", updateEvery: "once a week" },
    { slug: "abuja", name: "Abuja", state: "FCT", updateEvery: "once a week" },
    { slug: "port-harcourt", name: "Port Harcourt", state: "Rivers", updateEvery: "once a week" },
    { slug: "benin-city", name: "Benin City", state: "Edo", updateEvery: "once a week" },
    { slug: "calabar", name: "Calabar", state: "Cross River", updateEvery: "once a week" },
    { slug: "uyo", name: "Uyo", state: "Akwa Ibom", updateEvery: "once a week" }
  ],
  staleDays: 7,
  minSellersToIndex: 3,
  prices: [
  ]
};
