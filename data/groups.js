/*
  Pamoni directory data.

  LIVE_GROUPS: add one object per organizer AFTER they approve their preview.
  Copy the template below, fill it in, and save. Filters, search and cards update automatically.

  {
    name: "Group name",
    slug: "group-name",        // Optional. Page name used in /slug/ (and old ?group=slug links). Leave out to build one from the name.
    tag: "Founding Group",
    status: "Open",            // Open, Filling fast, Waitlist or Closed
    open: true,
    category: "Foodstuff savings",  // one of the nine names in PAMONI_CATEGORIES below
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
    verification: "Verified by Pamoni.",
    whatsapp: "08000000000",
    whatsappDisplay: "0800 000 0000",

    // Optional, for categories that are not savings groups (market runners, food marts, hampers).
    // "services" works like "plans". Use "price" instead of "monthly" and add "unit" when the price is not monthly.
    // services: [
    //   { name: "Market run", price: "\u20A62,000", unit: "per trip", items: ["What is included"] }
    // ],
    // deliveryAreas: "Ikeja, Ojodu and Berger",
    // facts: [ { label: "Order days", value: "Mondays and Thursdays" }, { label: "Delivery areas", value: "Ikeja and Ojodu" } ],
    // facts replaces the row of details (Cycle, Schedule and so on). Leave out any detail a group does not have and it is hidden.
    // plansTitle, priceUnit, plansLabel, viewLabel and photosTitle change the headings if the category wording does not fit.

    // Optional. Group logo (not a personal photo). Leave out to show initials automatically.
    logo: "assets/groups/group-name-logo.jpg",

    // Optional. Number of deliveries Pamoni has confirmed for this group. Shows "N deliveries done" on the All groups card.
    deliveriesDone: 3,

    // Optional. Member reviews for "What members say" on the group page. Add one only after Pamoni checks it.
    // Leave the list empty to hide the section. Stars show only when 5 or more reviews have stars.
    reviews: [
      // { text: "Short review in the member's words", name: "First name", package: "Basic", month: "Dec 2026", stars: 5, reply: "Optional reply from the Organizer" }
    ],

    // Optional, for sellers: sellsTo ("Individuals", "Groups" or "Both"), market ("Mile 12"),
    // priceSource (true if this seller sends prices for the city price page), nextShareDate ("2027-01-06").
    // sellsTo shows a small line on the directory card. Leave any of them out when unknown.

    // Optional. Past delivery or haul photos. Leave out to show nothing extra.
    photos: [
      { src: "assets/groups/group-name-1.jpg", alt: "Packed foodstuff parcels", caption: "December delivery" },
      { src: "assets/groups/group-name-2.jpg", alt: "Members collecting parcels", caption: "Members pickup day" }
    ]
  }

  Put image files in assets/groups/. Use small JPG or WebP files (under about 300 KB each).
  Location fields used by the directory filter (built only from live groups):
    country: "Nigeria", state: "Cross River", coverage: "Single state", states: ["Cross River"]
    coverage is "Single state", "Multiple states" (list every state in states) or "Nationwide".
    Outside Nigeria use country, city (city or region) and coverage.
*/
window.PAMONI_CATEGORIES = [
  "Fresh produce sellers", "Market runners", "Meat and protein shares",
  "Farm direct", "Bulk buying", "Foodstuff savings",
  "Food marts and wholesalers", "Festive hampers and packages", "Soup and kitchen prep"
];
/* Short labels for the category chips. Cards, pages and forms use the full names above. */
window.PAMONI_CATEGORY_CHIPS = {
  "Fresh produce sellers": "Fresh produce",
  "Market runners": "Market runners",
  "Meat and protein shares": "Protein shares",
  "Farm direct": "Farm direct",
  "Bulk buying": "Bulk buying",
  "Foodstuff savings": "Food savings",
  "Food marts and wholesalers": "Food marts",
  "Festive hampers and packages": "Hampers",
  "Soup and kitchen prep": "Soup prep"
};
/* Older category names, still understood in links and data */
window.PAMONI_CATEGORY_ALIASES = {
  "Food savings": "Foodstuff savings",
  "Meat and cow sharing": "Meat and protein shares",
  "Christmas and Easter hampers": "Festive hampers and packages"
};
window.PAMONI_CITIES = ["Lagos", "Abuja", "Port Harcourt", "Calabar", "Uyo", "Ibadan", "Enugu"];

window.LIVE_GROUPS = [
  {
    name: "MIMI Foodstuff Savings Club",
    slug: "mimi",
    ogDescription: "Calabar foodstuff savings. Plans from ₦12,000/mo with full item lists and past delivery photos.",
    tag: "Founding Group",
    status: "Open",
    open: true,
    category: "Foodstuff savings",
    city: "Calabar",
    country: "Nigeria",
    state: "Cross River",
    coverage: "Single state",
    states: ["Cross River"],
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
    packagesNote: "Each package has basic food items. Tap any package to compare items. You can also message MIMI on WhatsApp for full details.",
    terms: "Free registration, foodstuff only, no cash payouts",
    verification: "Verified by Pamoni.",
    whatsapp: "07064721718",
    whatsappDisplay: "0706 472 1718",
    whatsappText: "Hi MIMI Foodstuff Savings Club, I found your group on Pamoni and would like to join.",
    // Member reviews shown under "What members say". Add each one by hand after Pamoni checks it:
    // { text: "...", name: "First name", package: "Essential", month: "Dec 2026", stars: 5, reply: "Optional Organizer reply" }
    reviews: [],
    photos: [
      { src: "assets/mimi/mimi-haul-1.jpg", alt: "Past foodstuff package delivery with rice, oil, pasta, tomato paste, and seasoning" },
      { src: "assets/mimi/mimi-haul-2.jpg", alt: "Past delivery haul with bag of rice, noodles, oil, pasta, and salt" },
      { src: "assets/mimi/mimi-haul-3.jpg", alt: "Past foodstuff bundle with groundnut oil, noodles, spaghetti, tomato mix, and salt" },
      { src: "assets/mimi/mimi-haul-4.jpg", alt: "Bulk foodstuff cartons and bags stacked for member distribution" }
    ]
  },
  {
    name: "Rewagold Food Hub",
    slug: "rewagold",
    ogDescription: "Lokogoma, Abuja foodstuff contribution for 2027. Packages from \u20A6250 a day with full item lists and a past sharing photo.",
    tag: "Founding Group",
    category: "Foodstuff savings",
    city: "Abuja",
    country: "Nigeria",
    state: "FCT",
    coverage: "Single state",
    states: ["FCT"],
    location: "Efab Estate, Lokogoma, Abuja",
    facts: [
      { label: "Scheme", value: "2027 Foodstuff Contribution" },
      { label: "Payment", value: "Daily, weekly or monthly" }
    ],
    plansTitle: "Packages",
    priceUnit: "daily",
    plans: [
      { name: "Package 1", monthly: "\u20A6250", weekly: "\u20A61,750", total: "or \u20A67,750 monthly", items: [
        "50kg Rice", "2L Groundnut oil", "5pcs of spaghetti", "Half ctn tomato paste", "2kg semo", "Maggi and salt"
      ] },
      { name: "Package 2", monthly: "\u20A6400", weekly: "\u20A62,800", total: "or \u20A612,400 monthly", items: [
        "50kg Rice", "3L Groundnut oil", "3L Palm oil", "Half ctn spaghetti", "1 ctn Indomitable", "400g Milo", "350g Milk",
        "Maggi and salt", "1 pack of drink", "Detergent", "Crayfish paint rubber", "1 ctn Tomato paste"
      ] },
      { name: "Package 3", monthly: "\u20A6400", weekly: "\u20A62,800", total: "or \u20A612,400 monthly", items: [
        "25L Groundnut oil", "1 ctn spaghetti", "1 paint rubber crayfish", "800g Milo", "750g Milk", "Half ctn tomato paste", "Maggi and salt", "1 chicken"
      ] },
      { name: "Package 4", monthly: "\u20A6500", weekly: "\u20A63,500", total: "or \u20A615,500 monthly", items: [
        "50kg Rice", "5L Groundnut oil", "3L Palm oil", "1 ctn spaghetti", "1 ctn Indomitable", "800g Milo", "750g Milk",
        "Half ctn tomato paste", "Maggi and salt", "1 paint rubber crayfish", "1 pack of drink", "1 chicken"
      ] },
      { name: "Package 5", monthly: "\u20A6500", weekly: "\u20A63,500", total: "or \u20A615,500 monthly", items: [
        "50kg Rice", "10L Groundnut oil", "1 ctn spaghetti", "1 ctn Indomitable", "800g Milo", "750g Milk", "1 ctn tomato paste",
        "Maggi and salt", "1 pack of drink", "Detergent", "1 chicken"
      ] },
      { name: "Package 6", monthly: "\u20A6500", weekly: "\u20A63,500", total: "or \u20A615,500 monthly", items: [
        "50kg Rice", "25L Groundnut oil", "1 ctn spaghetti", "1 ctn tomato paste", "1 Chicken", "Maggi and salt"
      ] },
      { name: "Provision package", monthly: "\u20A65,500", unit: "monthly", total: "January to December", items: [
        "Half carton of 170g detergent", "Half carton of bar soap", "4 rolls of Nasco cornflakes", "4 rolls of Coco Pop",
        "300g Golden Morn (2)", "5 rolls of Milo", "5 rolls of milk", "2kg 3 in 1 Checkers custard", "1kg sugar"
      ] }
    ],
    defaultPlan: 0,
    howItWorksTitle: "How it works",
    howItWorks: [
      { label: "Payment deadline", text: "Pay from January to December 2027. All payments must be done by 30 November 2027, including December's." },
      { label: "Collection", text: "Items are ready from the first week of December 2027. Pick up yourself, or ask for delivery. Delivery terms apply." },
      { label: "Clearance fee", text: "A \u20A62,000 clearance fee applies on collection day." },
      { label: "Price changes", text: "If food prices go up, members are told and may pay a little more. If prices go down, extra items are added to your package." },
      { label: "Refunds", text: "All payments are non-refundable. Read the rules before your first payment." },
      { label: "Referral bonus", text: "There is a referral bonus for eligible members." }
    ],
    packagesNote: "Each package shows its daily, weekly and monthly price. Tap any package to see what is inside. You can also message Rewagold Food Hub on WhatsApp for full details.",
    whatsapp: "08132514517",
    whatsappDisplay: "0813 251 4517",
    whatsappText: "Hi Rewagold Food Hub, I found your group on Pamoni and would like to join.",
    reviews: [],
    photos: [
      { src: "assets/groups/rewagold-sharing-1.jpg", alt: "Past sharing with rows of packed foodstuff parcels on yellow kegs in a compound" }
    ]
  },
  {
    name: "Vee Foodstuffs",
    slug: "vee-foodstuffs",
    ogDescription: "Lagos foodstuff savings group. VEE 2027 Foodstuffs Contributions at \u20A64,000 weekly, with the full item list and nationwide delivery.",
    tag: "Founding Group",
    status: "Open",
    open: true,
    category: "Foodstuff savings",
    city: "Lagos",
    country: "Nigeria",
    state: "Lagos",
    coverage: "Nationwide",
    location: "Lagos State",
    facts: [
      { label: "Starts", value: "3 January 2027" },
      { label: "Last payment", value: "28 November 2027" },
      { label: "Food delivery", value: "First week of December 2027" },
      { label: "Payment", value: "\u20A64,000 weekly, Monday or Sunday" },
      { label: "Delivery", value: "Nationwide" },
      { label: "Plan", value: "VEE 2027 Foodstuffs Contributions" }
    ],
    dates: [
      { label: "Starts", value: "3 Jan 2027" },
      { label: "Last payment", value: "28 Nov 2027" },
      { label: "Food delivery", value: "First week of Dec 2027" }
    ],
    updated: "2026-12-24",
    plansTitle: "Package",
    priceUnit: "weekly",
    plans: [
      { name: "Foodstuffs package", monthly: "\u20A64,000", items: [
        "1 bag of rice", "1 carton of spaghetti", "5 litres groundnut oil", "1 carton of Indomie", "1 carton of tomato paste",
        "Chicken flavour Maggi", "1 crate of eggs", "Milo and milk refill 400g", "Custard 400g", "Semo 5kg",
        "Soft drinks", "Crayfish", "Live chicken", "Salt", "Sugar", "Red oil"
      ] }
    ],
    defaultPlan: 0,
    packagesNote: "Motto: Little Contributions, Greater Blessings. Tap the package to see what members get. You can also message Vee Foodstuffs on WhatsApp for full details.",
    howItWorksTitle: "How it works",
    howItWorks: [
      { label: "Payment", text: "Pay \u20A64,000 weekly, on Monday or Sunday. Payment is by transfer only." },
      { label: "Dates", text: "Contributions run from 3 January 2027 to 28 November 2027. Members get their foodstuffs in the first week of December 2027." },
      { label: "Delivery", text: "Nationwide delivery." },
      { label: "Refunds", text: "After payment starts, the money is non-refundable. There is no cash back, only foodstuffs." }
    ],
    whatsapp: "08137664214",
    whatsappDisplay: "0813 766 4214",
    whatsappText: "Hi Vee Foodstuffs, I found your group on Pamoni and would like to join.",
    reviews: [],
    photosTitle: "Flyer",
    photos: [
      { src: "assets/groups/vee-flyer.jpg", alt: "VEE 2027 Foodstuffs Contributions flyer with the \u20A64,000 weekly package and the list of items members get" }
    ]
  }
];

/*
  PREVIEW_GROUPS: Organizer pages waiting for the Organizer's approval.
  They open only by their own link (for example https://usepamoni.com/rewagold/) and never appear in All groups,
  the hero, search, filters or the location list. They show "Preview" instead of "Verified by Pamoni".
  When the Organizer approves, move the object into LIVE_GROUPS above, remove "preview: true", and run
  node scripts/build-group-pages.js
*/
window.PREVIEW_GROUPS = [
  {
    name: "Honeypot Kitchen",
    slug: "honeypot-kitchen",
    preview: true,
    ogDescription: "Preview page for Honeypot Kitchen, Apo Resettlement, Abuja. Yearly Food Contribution 2026/2027 with 8 packages from \u20A69,300 monthly.",
    tag: "Preview",
    category: "Foodstuff savings",
    city: "Abuja",
    country: "Nigeria",
    state: "FCT",
    coverage: "Single state",
    states: ["FCT"],
    location: "Apo Resettlement, Abuja",
    facts: [
      { label: "Plan", value: "Yearly Food Contribution 2026/2027" },
      { label: "Payment", value: "Weekly, monthly or yearly" }
    ],
    plansTitle: "Packages",
    priceUnit: "monthly",
    plans: [
      { name: "\u20A6300 package", monthly: "\u20A69,300" },
      { name: "\u20A6500 package", monthly: "\u20A615,500" },
      { name: "\u20A6550 package", monthly: "\u20A617,050" },
      { name: "\u20A61,000 package", monthly: "\u20A631,000" },
      { name: "\u20A62,000 package", monthly: "\u20A662,000" },
      { name: "\u20A63,000 package", monthly: "\u20A693,000" },
      { name: "\u20A64,000 package", monthly: "\u20A6124,000" },
      { name: "\u20A65,000 package", monthly: "\u20A6155,000" }
    ],
    packagesNote: "Prices shown are monthly. The flyer shows rice 50kg, palm oil, vegetable oil, Indomie, spaghetti, tomato paste, Semovita, salt, beans, yam, plantain and chicken. Message Honeypot Kitchen on WhatsApp to ask what each package includes.",
    howItWorksTitle: "How it works",
    howItWorks: [
      { label: "Payment", text: "Pay weekly, monthly or yearly." },
      { label: "Collection", text: "Members receive their assigned food package at the end of the contribution cycle." }
    ],
    whatsapp: "08171498803",
    whatsappDisplay: "0817 149 8803",
    whatsappText: "Hi Honeypot Kitchen, I found your group on Pamoni and would like to join.",
    reviews: [],
    photosTitle: "Flyer",
    photos: [
      { src: "assets/groups/honeypot-flyer.jpg", alt: "Honeypot Kitchen Yearly Food Contribution 2026/2027 flyer with the eight packages and their monthly prices" }
    ]
  },

];
