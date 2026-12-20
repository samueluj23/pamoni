/*
  Pamoni directory data.

  LIVE_GROUPS: add one object per organizer AFTER they approve their preview.
  Copy the template below, fill it in, and save. Filters, search and cards update automatically.

  {
    name: "Group name",
    tag: "Founding Group",
    status: "Open",            // Open, Filling fast, Waitlist or Closed
    open: true,
    category: "Food savings",  // Food savings, Bulk buying, Group thrift or Goal savings
    city: "Calabar",
    location: "Calabar, Cross River State",
    coverage: "Cross River State",
    cycle: "Jan to Nov 2027",
    schedule: "11 monthly",
    distribution: "Dec 2027",
    entry: "Free",
    // Use "plans" (or "packages"). Add "items" to let visitors tap a package and see its contents.
    plans: [
      { name: "Standard", monthly: "\u20A600,000", total: "\u20A6000,000 total", items: ["Item and quantity", "Item and quantity"] },
      { name: "Family", monthly: "\u20A600,000", total: "\u20A6000,000 total", items: ["Item and quantity", "Item and quantity"] }
    ],
    packagesNote: "Each package includes essential foodstuffs. Contact the organizer on WhatsApp for the full list.",
    terms: "Foodstuff only, no cash payouts.",
    verification: "Checked by Pamoni.",
    whatsapp: "08000000000",
    whatsappDisplay: "0800 000 0000",

    // Optional. Group logo (not a personal photo). Leave out to show initials automatically.
    logo: "assets/groups/group-name-logo.jpg",

    // Optional. Past delivery or haul photos. Leave out to show nothing extra.
    photos: [
      { src: "assets/groups/group-name-1.jpg", alt: "Packed foodstuff parcels", caption: "December delivery" },
      { src: "assets/groups/group-name-2.jpg", alt: "Members collecting parcels", caption: "Members pickup day" }
    ]
  }

  Put image files in assets/groups/. Use small JPG or WebP files (under about 300 KB each).
  city must match one filter: Lagos, Abuja, Port Harcourt, Calabar, Uyo, Ibadan, Enugu.
*/
window.PAMONI_CATEGORIES = ["Food savings", "Bulk buying", "Group thrift", "Goal savings"];
window.PAMONI_CITIES = ["Lagos", "Abuja", "Port Harcourt", "Calabar", "Uyo", "Ibadan", "Enugu"];

window.LIVE_GROUPS = [
  {
    name: "MIMI Foodstuff Savings Club",
    tag: "Founding Group",
    status: "Open",
    open: true,
    category: "Food savings",
    city: "Calabar",
    location: "Calabar, Cross River State",
    cycle: "Jan 1 to Nov 30, 2027",
    schedule: "11 monthly payments",
    distribution: "Dec 2027",
    entry: "Free registration",
    plans: [
      { name: "Essential", monthly: "\u20A612,000", total: "\u20A6132,000 total", items: [
        "1 Bag of Rice (25kg)", "1 Live Chicken", "2 Litres Groundnut Oil", "3 Tins Tomato Paste", "1 Carton Noodles",
        "1 Sachet Seasoning Cubes", "1 Sachet Salt", "7 Packs Spaghetti", "3 Tins Sardine", "15 Pieces IBAT Fish", "1 Medium Detergent"
      ] },
      { name: "Family", monthly: "\u20A615,500", total: "\u20A6170,500 total", items: [
        "1 Bag of Rice (50kg)", "1 Live Chicken", "2 Litres Groundnut Oil", "4 Tins Tomato Paste", "1 Carton Noodles",
        "2 Sachets Seasoning Cubes", "1 Sachet Salt", "10 Packs Spaghetti", "3 Tins Sardine", "20 Pieces IBAT Fish", "1 Sachet Milk", "1 Medium Detergent"
      ] },
      { name: "Premium Family", monthly: "\u20A620,000", total: "\u20A6220,000 total", items: [
        "1 Bag of Rice (50kg)", "2 Live Chickens", "3 Litres Groundnut Oil", "5 Tins Tomato Paste", "1 Carton Noodles",
        "2 Sachets Seasoning Cubes", "2 Sachets Salt", "1 Carton Spaghetti", "5 Tins Sardine", "25 Pieces IBAT Fish", "1 Sachet Milk", "1 Sachet Sugar", "1 Big Detergent"
      ] }
    ],
    defaultPlan: 0,
    packagesNote: "Each package contains essential foodstuffs. Tap any package to compare items, or message MIMI on WhatsApp for full details.",
    terms: "Free registration, foodstuff only, no cash payouts",
    verification: "Checked by Pamoni.",
    whatsapp: "07064721718",
    whatsappDisplay: "0706 472 1718",
    whatsappText: "Hi MIMI Foodstuff Savings Club, I found your group on Pamoni and would like to join.",
    photos: [
      { src: "assets/mimi/mimi-haul-1.jpg", alt: "Past foodstuff package delivery with rice, oil, pasta, tomato paste, and seasoning" },
      { src: "assets/mimi/mimi-haul-2.jpg", alt: "Past delivery haul with bag of rice, noodles, oil, pasta, and salt" },
      { src: "assets/mimi/mimi-haul-3.jpg", alt: "Past foodstuff bundle with groundnut oil, noodles, spaghetti, tomato mix, and salt" },
      { src: "assets/mimi/mimi-haul-4.jpg", alt: "Bulk foodstuff cartons and bags stacked for member distribution" }
    ]
  }
];


window.EXAMPLE_GROUP = {
  example: true,
  name: "Example Lagos Food Pool",
  tag: "Example preview",
  status: "Open",
  open: true,
  category: "Food savings",
  city: "Lagos",
  location: "Lagos",
  coverage: "Lagos",
  cycle: "Jan to Nov 2027",
  schedule: "11 monthly",
  distribution: "Dec 2027",
  entry: "Free",
  plans: [
    { name: "Standard", monthly: "\u20A610,000", total: "\u20A6110,000 total", items: ["Rice, 5kg", "Vegetable oil, 1L", "Beans, 2kg", "Garri, 2kg", "Tomato paste, 2 tins", "Seasoning cubes, 1 pack"] },
    { name: "Family", monthly: "\u20A615,000", total: "\u20A6165,000 total", items: ["Rice, 10kg", "Vegetable oil, 2L", "Beans, 3kg", "Garri, 3kg", "Tomato paste, 4 tins", "Seasoning cubes, 2 packs", "Spaghetti, 1 pack"] },
    { name: "Premium", monthly: "\u20A620,000", total: "\u20A6220,000 total", items: ["Rice, 25kg", "Vegetable oil, 3L", "Beans, 5kg", "Garri, 5kg", "Tomato paste, 1 carton", "Seasoning cubes, 3 packs", "Spaghetti, 2 packs", "Semovita, 2kg"] }
  ],
  packagesNote: "Each package includes essential foodstuffs. Contact the organizer on WhatsApp for the full list.",
  terms: "Each group sets its own schedule and payout rules.",
  verification: "Each organizer is checked by Pamoni before listing."
};
