/*
  Pamoni 2027 directory data.

  LIVE_GROUPS: add one object per coordinator AFTER they approve their preview.
  Copy the template below, fill it in, and save. Filters, search and cards update automatically.

  {
    name: "Group name",
    tag: "Founding Group",
    status: "Open for 2027",
    open: true,
    city: "Calabar",
    location: "Calabar, Cross River State",
    coverage: "Cross River State",
    cycle: "Jan to Nov 2027",
    schedule: "11 monthly",
    distribution: "Dec 2027",
    entry: "Free",
    plans: [
      { name: "Standard", monthly: "\u20A600,000", total: "\u20A6000,000 total" }
    ],
    terms: "Foodstuff only, no cash payouts.",
    verification: "Checked by Pamoni.",
    whatsapp: "08000000000",
    whatsappDisplay: "0800 000 0000"
  }

  city must match one filter exactly: Lagos, Abuja, Calabar, Port Harcourt, Ibadan, Enugu.
*/
window.PAMONI_CITIES = ["Lagos", "Abuja", "Calabar", "Port Harcourt", "Ibadan", "Enugu"];

window.LIVE_GROUPS = [];

window.EXAMPLE_GROUP = {
  example: true,
  name: "Example Lagos Food Pool",
  tag: "Example preview",
  status: "Sample layout",
  open: true,
  city: "Lagos",
  location: "Lagos",
  coverage: "Lagos",
  cycle: "Jan to Nov 2027",
  schedule: "11 monthly",
  distribution: "Dec 2027",
  entry: "Free",
  plans: [
    { name: "Standard", monthly: "\u20A610,000", total: "\u20A6110,000 total" },
    { name: "Family", monthly: "\u20A615,000", total: "\u20A6165,000 total" },
    { name: "Premium", monthly: "\u20A620,000", total: "\u20A6220,000 total" }
  ],
  terms: "Example figures only. Real listings show each coordinator's own plans and rules.",
  verification: "Real groups are checked by Pamoni before they are listed."
};
