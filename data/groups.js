/*
  Pamoni directory data.

  LIVE_GROUPS: add one object per organizer AFTER they approve their preview.
  Set updatedAt to the date of the latest change to each listing. It is used to rank the directory.
  Copy the template below, fill it in, and save. Filters, search and cards update automatically.

  {
    name: "Group name",
    slug: "group-name",        // Optional. Page name used in /slug/ (and old ?group=slug links). Leave out to build one from the name.
    tag: "Founding Group",     // Founding listings automatically show "Founding Seller" for seller categories.
    // Optional: listingType: "seller" or "group" overrides the category for this label.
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
    whatsapp: "08000000000",  // The build encodes new numbers automatically.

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

    // Optional Status picture settings for sellers:
    //   statusHeadline: short headline saying what the seller sells (otherwise built from the first product names).
    //   statusPhotos: four real product photos, each { src, focusX, focusY } (focus from 0 to 1). Otherwise the first four photos.
    //   statusCrop on a photo: optional [left, top, right, bottom], each from 0 to 1. Overrides focusX and focusY in the Status picture.
    //   statusPrice: starting price such as "₦5,000". Otherwise uses the lowest listed product price. Hidden when there is none.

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
    updatedAt: "2026-12-21",
    ogDescription: "Calabar foodstuff savings. Plans from ₦12,000 monthly with full item lists and past delivery photos.",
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
    terms: "Free registration, foodstuff only, no cash payouts",
    verification: "Verified by Pamoni.",
    whatsapp: "enc:ODE3MTI3NDYwNzA=",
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
    updatedAt: "2026-12-24",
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
      { label: "Collection", text: "Ready from the first week of December 2027. Pick up or ask for delivery, subject to delivery terms." },
      { label: "Clearance fee", text: "Pay a \u20A62,000 clearance fee when collecting." },
      { label: "Price changes", text: "If food prices go up, members are told and may pay a little more. If prices go down, extra items are added to your package." },
      { label: "Refunds", text: "All payments are non-refundable. Read the rules before your first payment." },
      { label: "Referral bonus", text: "There is a referral bonus for eligible members." }
    ],
    whatsapp: "enc:NzE1NDE1MjMxODA=",
    whatsappText: "Hi Rewagold Food Hub, I found your group on Pamoni and would like to join.",
    reviews: [],
    photos: [
      { src: "assets/groups/rewagold-sharing-1.jpg", alt: "Past sharing with rows of packed foodstuff parcels on yellow kegs in a compound" }
    ]
  },
  {
    name: "Vee Foodstuffs",
    slug: "vee-foodstuffs",
    updatedAt: "2026-12-24",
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
      { label: "Payment method", value: "Transfer only" }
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
    packagesNote: "Motto: Little Contributions, Greater Blessings.",
    howItWorksTitle: "How it works",
    howItWorks: [
      { label: "Refunds", text: "After payment starts, the money is non-refundable. There is no cash back, only foodstuffs." }
    ],
    whatsapp: "enc:NDEyNDY2NzMxODA=",
    whatsappText: "Hi Vee Foodstuffs, I found your group on Pamoni and would like to join.",
    reviews: [],
    photosTitle: "Flyer",
    photos: [
      { src: "assets/groups/vee-flyer.jpg", alt: "VEE 2027 Foodstuffs Contributions flyer with the \u20A64,000 weekly package and the list of items members get", excludeFromStatus: true }
    ]
  },
  {
    "name": "Merit Agrofoods",
    "slug": "merit",
    "updatedAt": "2026-12-31T11:06:00+01:00",
    "verified": false,
    "ogDescription": "Merit Agrofoods, Independence Layout, Enugu. 2027 weekly foodstuff contribution from ₦3,500 a week.",
    "tag": "Founding Group",
    "category": "Foodstuff savings",
    "city": "Enugu",
    "country": "Nigeria",
    "state": "Enugu",
    "coverage": "Single state",
    "states": [
      "Enugu"
    ],
    "location": "No 1 Ibusa Avenue, beside Psalms Hotel, Independence Layout, Enugu",
    "facts": [
      {
        "label": "Duration",
        "value": "1 Jan to 31 Dec 2027"
      },
      {
        "label": "Nov and Dec",
        "value": "Pay by 10 Nov 2027"
      }
    ],
    "plansTitle": "Foodstuff contribution",
    "priceUnit": "weekly",
    "plans": [
      {
        "name": "Plan A Premium",
        "monthly": "₦12,500",
        "total": "₦657,000 yearly"
      },
      {
        "name": "Plan B Standard Family",
        "monthly": "₦7,000",
        "total": "₦365,000 yearly"
      },
      {
        "name": "Plan C Basic",
        "monthly": "₦3,500",
        "total": "₦182,500 yearly"
      }
    ],
    "whatsapp": "enc:NzA5OTk4MzMwOTA=",
    "whatsappText": "Hi Merit Agrofoods, I found your group on Pamoni and would like to join.",
    "reviews": []
  },
  {
    "name": "Rukkies Food Bank 2027",
    "initials": "RF",
    "slug": "rukkies",
    "updatedAt": "2026-12-31T11:13:00+01:00",
    "ogDescription": "Rukkies Food Bank 2027, Udu Road, Delta. Daily food contribution plans from ₦1,200 a day.",
    "tag": "Founding Group",
    "category": "Foodstuff savings",
    "city": "Udu Road",
    "country": "Nigeria",
    "state": "Delta",
    "coverage": "Single state",
    "states": [
      "Delta"
    ],
    "location": "Udu Road, Delta",
    "facts": [
      {
        "label": "One-time registration fee",
        "value": "₦2,000"
      }
    ],
    "plansTitle": "Packages",
    "priceUnit": "daily",
    "plans": [
      {
        "name": "₦1,200 plan",
        "monthly": "₦1,200",
        "priceOnly": true,
        "total": "₦36,000 monthly",
        "items": [
          "50kg rice and 25kg rice",
          "5L groundnut oil",
          "5L palm oil",
          "1 carton spaghetti",
          "1 carton Indomie",
          "1 custard",
          "1 malt carton",
          "Garri 5kg",
          "1/2 tomatoes carton",
          "1/2 Peak carton",
          "Salt",
          "Sardine 10 pcs",
          "Knorr Maggi 2 pack",
          "Milo 1kg",
          "Tubers of yam"
        ]
      },
      {
        "name": "₦1,500 plan",
        "monthly": "₦1,500",
        "priceOnly": true,
        "total": "₦45,000 monthly",
        "items": [
          "50kg bag of rice (2 bags)",
          "10L groundnut oil",
          "5L palm oil",
          "1 carton spaghetti",
          "1 carton Indomie",
          "1 custard",
          "1 malt carton",
          "1 carton of beer",
          "Garri 5kg",
          "1 tin tomatoes carton",
          "1 tin Peak carton",
          "Salt",
          "Sardine 10 pcs",
          "Knorr Maggi 2 pack",
          "Milo 1kg",
          "Tubers of yam",
          "One big goat"
        ]
      }
    ],
    "whatsapp": "enc:MTYzMjYwNjYxODA=",
    "whatsappText": "Hi Rukkies Food Bank 2027, I found your group on Pamoni and would like to join.",
    "reviews": [],
    "verified": false,
    "avatarInitials": true,
    "photosTitle": "Our 2027 flyer",
    "heroPhoto": true,
    "photos": [
      {
        "src": "assets/groups/rukkies-flyer-2027.webp",
        "alt": "Rukkies Food Bank 2027 flyer showing both daily plans and their food items",
        "caption": "Our 2027 flyer",
        "flyer": true
      }
    ]
  },
  {
    name: "Victory Foodstuff Ventures",
    slug: "victory",
    updatedAt: "2026-12-31T11:21:00+01:00",
    statusHeadline: "Stockfish, prawns, pepper and egusi",
    statusPrice: "",
    statusPhotos: [
      { src: "assets/groups/victory-stockfish-heads-tied.jpg", focusX: .5, focusY: .2 },
      { src: "assets/groups/victory-dried-prawns.jpg", focusX: .5, focusY: .48 },
      { src: "assets/groups/victory-ground-pepper.jpg", focusX: .5, focusY: .48 },
      { src: "assets/groups/victory-egusi.jpg", focusX: .5, focusY: .48 }
    ],
    verified: false,
    ogDescription: "Victory Foodstuff Ventures is a foodstuff seller in Lagos with nationwide delivery. Stockfish heads, dried fish, periwinkle, dried prawns, crayfish, pepper, egusi and ogbono.",
    tag: "Founding Seller",
    category: "Food marts and wholesalers",
    city: "Lagos",
    country: "Nigeria",
    state: "Lagos",
    coverage: "Single state",
    states: ["Lagos"],
    location: "Lagos. Nationwide delivery",
    facts: [
      { label: "Orders", value: "On WhatsApp" }
    ],
    plansTitle: "What we sell",
    plansLabel: "Products",
    priceUnit: "",
    plans: [
      { name: "Stockfish heads", unit: "" },
      { name: "Dried fish", unit: "" },
      { name: "Periwinkle", unit: "" },
      { name: "Dried prawns", unit: "" },
      { name: "Crayfish", unit: "" },
      { name: "Pepper", unit: "" },
      { name: "Ground pepper", unit: "" },
      { name: "Egusi", unit: "" },
      { name: "Ogbono", unit: "" }
    ],
    packagesNote: "Message us on WhatsApp for prices and to place an order.",
    whatsapp: "enc:NjExNTk5MzQwNzA=",
    whatsappText: "Hi Victory Foodstuff Ventures, I found you on Pamoni and would like to ask about your foodstuff.",
    reviews: [],
    photosTitle: "Our foodstuff",
    photos: [
      { src: "assets/groups/victory-stockfish-heads.jpg", alt: "Stockfish heads stacked in a woven basket" },
      { src: "assets/groups/victory-periwinkle.jpg", alt: "Periwinkle in a yellow bowl" },
      { src: "assets/groups/victory-dried-prawns.jpg", alt: "Dried prawns in a clear bag" },
      { src: "assets/groups/victory-crayfish-sacks.jpg", alt: "Sacks of crayfish lined up under a shed" },
      { src: "assets/groups/victory-ground-pepper.jpg", alt: "A mound of ground pepper on a tray" },
      { src: "assets/groups/victory-market-stall.jpg", alt: "Market stall with crayfish, ground pepper and dried pepper in bowls and sacks" },
      { src: "assets/groups/victory-stockfish-heads-tied.jpg", alt: "Stockfish heads tied with string in a basket" },
      { src: "assets/groups/victory-ogbono.jpg", alt: "A bowl of ogbono seeds" },
      { src: "assets/groups/victory-egusi.jpg", alt: "Egusi seeds held in a hand" }
    ],
    "productGroups": [
      {"name":"Dried fish","icon":"fish","items":["Stockfish heads","Dried fish","Dried prawns"]},
      {"name":"Seafood","icon":"seafood","items":["Periwinkle","Crayfish"]},
      {"name":"Soup and spices","icon":"soup","items":["Pepper","Ground pepper","Egusi","Ogbono"]}
    ]
  },
  {
    "name": "AMVY Shopping Plaza",
    "slug": "amvy",
    "updatedAt": "2026-12-31T12:38:00+01:00",
    "verified": false,
    "ogDescription": "AMVY Shopping Plaza is a foodstuff savings group at Polytechnic Nekede, Owerri, Imo. Daily contribution plans from ₦400.",
    "tag": "Founding Group",
    "category": "Foodstuff savings",
    "city": "Owerri",
    "country": "Nigeria",
    "state": "Imo",
    "coverage": "Single state",
    "states": [
      "Imo"
    ],
    "location": "Polytechnic Nekede, Owerri, Imo State",
    "facts": [
      {
        "label": "Payment",
        "value": "Daily"
      },
      {
        "label": "Yearly registration",
        "value": "₦800"
      }
    ],
    "plansTitle": "Packages",
    "priceUnit": "daily",
    "plans": [
      {
        "name": "Yearly plan, ₦400",
        "displayName": "Yearly plan",
        "monthly": "₦400",
        "items": [
          "50kg rice",
          "1 carton Indomitable",
          "1 carton sachet tomatoes",
          "3 litres Kings oil",
          "3 litres red oil",
          "2 packs of Knorr",
          "2 big salts",
          "500g milk",
          "500g Milo",
          "Half carton of spaghetti",
          "1 plastic Coke"
        ]
      },
      {
        "name": "Yearly plan, ₦500",
        "displayName": "Yearly plan",
        "monthly": "₦500",
        "items": [
          "50kg rice",
          "1 carton Indomitable",
          "4 litres palm oil",
          "5 litres Kings oil",
          "Half carton tin tomatoes",
          "2 big salts",
          "1 paint of crayfish",
          "1 paint of beans",
          "Half carton spaghetti",
          "2 packs of Knorr Maggi",
          "500g milk",
          "500g Milo",
          "1 pack of Coke"
        ]
      }
    ],
    "whatsapp": "enc:NTI2ODgxNDAxODA=",
    "whatsappText": "Hi AMVY Shopping Plaza, I found your group on Pamoni and would like to join.",
    "reviews": [],
    "photosTitle": "Packed foodstuff",
    "photos": [
      {
        "src": "assets/groups/amvy-packages.jpg",
        "alt": "Packed foodstuff with rice bags, pots, a gas cylinder and cartons"
      }
    ]
  },
  {
    "name": "S.T Food",
    "slug": "stfood",
    "updatedAt": "2026-12-31T12:47:00+01:00",
    "verified": false,
    "tag": "Founding Group",
    "ogDescription": "S.T Food is a foodstuff savings group in Yenagoa, Bayelsa. 2027 foodstuff, stockfish, goat and cow contributions from ₦1,300 monthly.",
    "category": "Foodstuff savings",
    "city": "Yenagoa",
    "country": "Nigeria",
    "state": "Bayelsa",
    "coverage": "Single state",
    "states": [
      "Bayelsa"
    ],
    "location": "Yenagoa, Bayelsa",
    "facts": [
      {
        "label": "Duration",
        "value": "10 months"
      },
      {
        "label": "Monthly deadline",
        "value": "31st to 4th"
      }
    ],
    "plansTitle": "2027 contribution",
    "priceUnit": "monthly",
    "plans": [
      {
        "name": "Foodstuff",
        "monthly": "₦12,500"
      },
      {
        "name": "Stockfish",
        "monthly": "₦1,300"
      },
      {
        "name": "Stockfish",
        "monthly": "₦2,600"
      },
      {
        "name": "Goat",
        "monthly": "₦9,000"
      },
      {
        "name": "Cow",
        "monthly": "₦7,500"
      }
    ],
    "hideHowItWorksTitle": true,
    "howItWorks": [
      {
        "label": "Pickup",
        "text": "Ebis Mechanic, Amarata, by Express"
      }
    ],
    "whatsapp": "enc:OTMyODUwMTMxODA=",
    "whatsappText": "Hi S.T Food, I found your group on Pamoni and would like to join.",
    "reviews": []
  },
  {
    "name": "Annie's Super Stores",
    "slug": "annies",
    "updatedAt": "2026-12-31T14:52:02+01:00",
    "statusHeadline": "Snail, bonga, magala and oporo",
    "statusPrice": "",
    "statusPhotos": [
      {
        "src": "assets/groups/annies-o9s6hy-dried-snail.jpg",
        "focusX": 0.5,
        "focusY": 0.49,
        "statusCrop": [0, 0, 1, 0.9171]
      },
      {
        "src": "assets/groups/annies-o9s6hy-deboned-bonga.jpg",
        "focusX": 0.5,
        "focusY": 0.57,
        "statusCrop": [0.1046, 0, 0.8954, 0.8449]
      },
      {
        "src": "assets/groups/annies-o9s6hy-bayelsa-magala.jpg",
        "focusX": 0.5,
        "focusY": 0.53,
        "statusCrop": [0, 0, 1, 0.7132]
      },
      {
        "src": "assets/groups/annies-o9s6hy-nembe-oporo.jpg",
        "focusX": 0.5,
        "focusY": 0.51,
        "statusCrop": [0.096, 0, 0.904, 0.8218]
      }
    ],
    "verified": false,
    "ogDescription": "Annie's Super Stores sells crayfish, seafood, dried fish, stockfish and other foodstuffs. Based in Elelenwo, Port Harcourt, with nationwide delivery. Order on WhatsApp.",
    "ogImage": "assets/share/annies-20261231.jpg",
    "tag": "Founding Seller",
    "category": "Food marts and wholesalers",
    "listingType": "seller",
    "city": "Port Harcourt",
    "country": "Nigeria",
    "state": "Rivers",
    "coverage": "Single state",
    "states": [
      "Rivers"
    ],
    "location": "Elelenwo, Port Harcourt",
    "facts": [
      {
        "label": "Delivery",
        "value": "Nationwide"
      },
      {
        "label": "Export",
        "value": "Available"
      },
      {
        "label": "Sales",
        "value": "Wholesale and retail"
      },
      {
        "label": "Orders",
        "value": "WhatsApp"
      }
    ],
    "plansTitle": "What we sell",
    "plansLabel": "Products",
    "planWord": "product",
    "priceUnit": "",
    "plans": [
      {
        "name": "Nembe crayfish",
        "unit": ""
      },
      {
        "name": "Native crayfish",
        "unit": ""
      },
      {
        "name": "Crayfish bags in different sizes",
        "unit": ""
      },
      {
        "name": "Oporo (fresh and dried)",
        "unit": ""
      },
      {
        "name": "Nembe oporo",
        "unit": ""
      },
      {
        "name": "Fresh shrimps",
        "unit": ""
      },
      {
        "name": "Fresh crabs",
        "unit": ""
      },
      {
        "name": "Fresh seafood",
        "unit": ""
      },
      {
        "name": "Periwinkle (fresh and dried)",
        "unit": ""
      },
      {
        "name": "Ngolo (fresh and dried)",
        "unit": ""
      },
      {
        "name": "Water snail (fresh and dried)",
        "unit": ""
      },
      {
        "name": "Mgbe (fresh and dried)",
        "unit": ""
      },
      {
        "name": "Snails, different sizes",
        "unit": ""
      },
      {
        "name": "Extra jumbo snails",
        "unit": ""
      },
      {
        "name": "Dried snail",
        "unit": ""
      },
      {
        "name": "Stockfish, different types",
        "unit": ""
      },
      {
        "name": "Stockfish cutlets",
        "unit": ""
      },
      {
        "name": "Dried fishes",
        "unit": ""
      },
      {
        "name": "Deboned bonga",
        "unit": ""
      },
      {
        "name": "Kpanla fish",
        "unit": ""
      },
      {
        "name": "Bayelsa magala",
        "unit": ""
      },
      {
        "name": "Deboned Bayelsa magala",
        "unit": ""
      },
      {
        "name": "River catfish cut cut",
        "unit": ""
      },
      {
        "name": "Sole fish",
        "unit": ""
      },
      {
        "name": "Meat drying",
        "unit": ""
      },
      {
        "name": "Hand-peeled egusi",
        "unit": ""
      },
      {
        "name": "Okpei",
        "unit": ""
      },
      {
        "name": "Ogbono",
        "unit": ""
      },
      {
        "name": "Dried vegetables",
        "unit": ""
      },
      {
        "name": "Palm oil",
        "unit": ""
      },
      {
        "name": "Dried peppers",
        "unit": ""
      },
      {
        "name": "Spices",
        "unit": ""
      },
      {
        "name": "Garri",
        "unit": ""
      },
      {
        "name": "Plantain",
        "unit": ""
      },
      {
        "name": "Potatoes",
        "unit": ""
      },
      {
        "name": "Breadfruit (fresh and dried)",
        "unit": ""
      },
      {
        "name": "Fried ukwa",
        "unit": ""
      }
    ],
    "packagesNote": "Message us on WhatsApp for prices and orders.",
    "whatsapp": "enc:OTIzMDAzNDAxODQzMg==",
    "whatsappText": "Hi Annie's Super Stores, I found you on Pamoni and would like to ask about your foodstuff.",
    "reviews": [],
    "photosTitle": "Our foodstuff",
    "photos": [
      {
        "src": "assets/groups/annies-o9s6hy-dried-snail.jpg",
        "alt": "Dark dried snails heaped above the rim of a red tomato paste tin",
        "caption": "Dried snail"
      },
      {
        "src": "assets/groups/annies-o9s6hy-deboned-bonga.jpg",
        "alt": "A hand holding a yellow bucket overflowing with dry golden deboned bonga fish",
        "caption": "Deboned bonga"
      },
      {
        "src": "assets/groups/annies-o9s6hy-bayelsa-magala.jpg",
        "alt": "Large pieces of brown smoked Bayelsa magala stacked in an orange bucket",
        "caption": "Bayelsa magala (smoked fish)"
      },
      {
        "src": "assets/groups/annies-o9s6hy-nembe-oporo.jpg",
        "alt": "Nembe oporo dried prawns piled in and around a round basket",
        "caption": "Nembe oporo (dried prawns)"
      },
      {
        "src": "assets/groups/annies-o9s6hy-nembe-crayfish.jpg",
        "alt": "Nembe crayfish heaped in a cup and spread on a tray"
      },
      {
        "src": "assets/groups/annies-o9s6hy-snails.jpg",
        "alt": "Snails in different sizes in a pink bowl"
      },
      {
        "src": "assets/groups/annies-o9s6hy-stockfish.jpg",
        "alt": "A hand holding a large piece of stockfish above more stockfish"
      },
      {
        "src": "assets/groups/annies-o9s6hy-river-catfish.jpg",
        "alt": "River catfish cut cut in a yellow bucket"
      },
      {
        "src": "assets/groups/annies-o9s6hy-hand-peeled-melon.jpg",
        "alt": "A bucket filled with hand-peeled melon seeds"
      },
      {
        "src": "assets/groups/annies-o9s6hy-breadfruit.jpg",
        "alt": "A bucket of breadfruit surrounded by more breadfruit"
      }
    ],
    "isSeller": true,
    "compactProducts": true,
    "alsoOffers": [
      {
        "text": "Food sharing",
        "icon": "food"
      },
      {
        "text": "Goat and cow meat sharing",
        "icon": "meat"
      },
      {
        "text": "Market errands",
        "icon": "market"
      }
    ],
    "instagram": "anniessuperstores",
    "facebook": "https://www.facebook.com/profile.php?id=61574498348521",
    "facebookName": "Annie's Super Stores",
    "preferFacebook": true,
    "sellAllLabel": "See everything she sells",
    "productGroups": [
      {"name":"Seafood","icon":"seafood","items":["Fresh shrimps","Fresh crabs","Fresh seafood","Periwinkle (fresh and dried)"]},
      {"name":"Dried fish","icon":"fish","items":["Stockfish, different types","Stockfish cutlets","Dried fishes","Deboned bonga","Kpanla fish","Bayelsa magala","Deboned Bayelsa magala","River catfish cut cut","Sole fish"]},
      {"name":"Crayfish and oporo","icon":"crayfish","items":["Nembe crayfish","Native crayfish","Crayfish bags in different sizes","Oporo (fresh and dried)","Nembe oporo"]},
      {"name":"Snails","icon":"snail","items":["Ngolo (fresh and dried)","Water snail (fresh and dried)","Mgbe (fresh and dried)","Snails, different sizes","Extra jumbo snails","Dried snail"]},
      {"name":"Soup and spices","icon":"soup","items":["Hand-peeled egusi","Okpei","Ogbono","Dried vegetables","Palm oil","Dried peppers","Spices","Fried ukwa"]},
      {"name":"Staples","icon":"staple","items":["Garri","Plantain","Potatoes","Breadfruit (fresh and dried)"]},
      {"name":"Meat","icon":"meat","items":["Meat drying"]}
    ]
  },
  {
    "name": "Chilee Foods N More",
    "initials": "CF",
    "slug": "chilee",
    "ogDescription": "Chilee Foods N More, Tank, Rumuokwurushi, Port Harcourt. 4 packages from ₦270 a day. Registration fee ₦1,000.",
    "tag": "Founding Group",
    "category": "Foodstuff savings",
    "city": "Port Harcourt",
    "country": "Nigeria",
    "state": "Rivers",
    "coverage": "Single state",
    "states": [
      "Rivers"
    ],
    "location": "Tank, Rumuokwurushi, Port Harcourt",
    "facts": [
      {
        "label": "Registration fee",
        "value": "₦1,000"
      }
    ],
    "plansTitle": "Packages",
    "priceUnit": "daily",
    "plans": [
      {
        "name": "Silver",
        "monthly": "₦270",
        "total": "or ₦8,370 monthly",
        "weekly": "₦1,890",
        "items": [
          "25kg of rice",
          "3 litres of groundnut oil",
          "2 litres of red oil",
          "Half carton of spaghetti",
          "1 carton of sachet tomato paste",
          "1kg of salt",
          "1 carton of Indomitable noodles",
          "5 Viva tablet soaps",
          "1 pack of Maggi"
        ]
      },
      {
        "name": "Silver Pro",
        "monthly": "₦750",
        "total": "or ₦23,250 monthly",
        "weekly": "₦5,250",
        "items": [
          "1 bag of rice",
          "5 litres of groundnut oil",
          "3 litres of red oil",
          "Half carton of round-tin tomatoes",
          "Milk 800g",
          "Milo 800g",
          "1 paint bucket of crayfish",
          "2 paint buckets of beans",
          "3 paint buckets of garri",
          "1 pack of salt",
          "1 pack of sugar",
          "1 carton of noodles",
          "1 carton of spaghetti",
          "1 pack of mineral",
          "5 Viva tablet soaps",
          "1 pack of Maggi"
        ]
      },
      {
        "name": "Gold",
        "monthly": "₦880",
        "total": "or ₦27,280 monthly",
        "weekly": "₦6,160",
        "items": [
          "2 bags of rice",
          "5 litres of groundnut oil",
          "3 litres of red oil",
          "1 basin of garri",
          "3 paint buckets of beans",
          "1 paint bucket of crayfish",
          "1 pack of mineral",
          "2 packs of Maggi",
          "2 packs of salt",
          "1 carton of spaghetti",
          "1 carton of tomatoes",
          "5 Viva tablet soaps",
          "5 heads of stockfish"
        ]
      },
      {
        "name": "Platinum",
        "monthly": "₦1,000",
        "total": "or ₦31,000 monthly",
        "weekly": "₦7,000",
        "items": [
          "2 bags of rice",
          "5 litres of groundnut oil",
          "5 litres of red oil",
          "1 basin of garri",
          "5 tubers of yam",
          "1 crate of malt",
          "1 carton of spaghetti",
          "Milk 800g",
          "Milo 800g",
          "10 Viva tablet soaps",
          "2 big salt",
          "2 packs of Maggi",
          "1 paint bucket of crayfish",
          "3 paint buckets of beans",
          "1 pack of detergent",
          "1 carton of tomatoes",
          "8 heads of stockfish",
          "1 carton of noodles"
        ]
      }
    ],
    "howItWorksTitle": "How it works",
    "howItWorks": [
      {
        "label": "Refunds",
        "text": "No refund after payment."
      }
    ],
    "whatsapp": "enc:MDcwNjAxMjgwODA=",
    "whatsappText": "Hi Chilee Foods N More, I found your group on Pamoni and would like to join.",
    "reviews": [],
    "verified": false,
    "updatedAt": "2026-12-31T17:43:17+01:00",
    "compactPackageItems": true,
    "photosTitle": "Our foodstuff",
    "photos": [
      {
        "src": "assets/groups/chilee-storeroom.jpg",
        "alt": "Storeroom filled with stacked bags of rice",
        "caption": "Rice bags in our storeroom",
        "statusCrop": [
          0,
          0.11,
          1,
          1.0116
        ]
      },
      {
        "src": "assets/groups/chilee-packed-packages.jpg",
        "alt": "Packed food packages with rice bags, bowls, noodles and tomato paste",
        "caption": "Packed food packages",
        "statusCrop": [
          0.0523,
          0,
          0.9477,
          1
        ]
      },
      {
        "src": "assets/groups/chilee-car-boot.jpg",
        "alt": "Car boot loaded with Milo, cooking oil, noodles and food cartons",
        "caption": "Food packages ready to deliver",
        "statusCrop": [
          0.1205,
          0,
          0.9195,
          1
        ]
      },
      {
        "src": "assets/groups/chilee-member-package.jpg",
        "alt": "One member's food package beside a car, with rice, oil and cartons",
        "caption": "One member's food package",
        "statusCrop": [
          0.0712,
          0,
          0.8888,
          1
        ]
      },
      {
        "src": "assets/groups/chilee-gas-cylinders.jpg",
        "alt": "Gas cylinders and a red wheelbarrow",
        "caption": "Gas cylinders and a wheelbarrow",
        "excludeFromStatus": true
      },
      {
        "src": "assets/groups/chilee-flyer-2027.jpg",
        "alt": "Chilee Foods N More 2027 flyer showing four packages, their contents and prices",
        "caption": "Our 2027 packages flyer",
        "flyer": true
      }
    ],
    "thumbs": {
      "avatar": {
        "assets/groups/chilee-storeroom.jpg": "assets/avatars/chilee-96.webp"
      },
      "strip": {
        "assets/groups/chilee-storeroom.jpg": "assets/thumbs/chilee-storeroom-360.webp",
        "assets/groups/chilee-packed-packages.jpg": "assets/thumbs/chilee-packed-packages-360.webp",
        "assets/groups/chilee-car-boot.jpg": "assets/thumbs/chilee-car-boot-360.webp",
        "assets/groups/chilee-member-package.jpg": "assets/thumbs/chilee-member-package-360.webp",
        "assets/groups/chilee-gas-cylinders.jpg": "assets/thumbs/chilee-gas-cylinders-360.webp",
        "assets/groups/chilee-flyer-2027.jpg": "assets/thumbs/chilee-flyer-2027-360.webp"
      },
      "dir": {
        "assets/groups/chilee-storeroom.jpg": "assets/directory/chilee-300.webp"
      }
    },
    "statusLayout": "fullscreen",
    "statusHeadline": "Foodstuff contribution 2027",
    "statusPrice": "₦270 a day",
    "statusShowPackages": true,
    "statusPhotos": [
      {
        "src": "assets/groups/chilee-storeroom.jpg",
        "statusCrop": [
          0,
          0.11,
          1,
          1.0116
        ]
      },
      {
        "src": "assets/groups/chilee-packed-packages.jpg",
        "statusCrop": [
          0.0523,
          0,
          0.9477,
          1
        ]
      },
      {
        "src": "assets/groups/chilee-car-boot.jpg",
        "statusCrop": [
          0.1205,
          0,
          0.9195,
          1
        ]
      },
      {
        "src": "assets/groups/chilee-member-package.jpg",
        "statusCrop": [
          0.0712,
          0,
          0.8888,
          1
        ]
      }
    ]
  }
];

/* Unapproved previews are kept in private storage outside this repository. See README.md. */

/* Seller-type founding listings get "Founding Seller" everywhere: page, directory and Status picture. */
window.PAMONI_SELLER_CATEGORIES = [
  "Fresh produce sellers", "Farm direct", "Food marts and wholesalers",
  "Festive hampers and packages", "Soup and kitchen prep"
];
(function () {
  function normalize(g) {
    if (!g) return;
    var raw = String(g.category || "").trim();
    var category = window.PAMONI_CATEGORY_ALIASES[raw] || raw;
    var type = String(g.listingType || "").trim().toLowerCase();
    var seller = type ? type === "seller" : (window.PAMONI_SELLER_CATEGORIES.indexOf(category) !== -1 || !!String(g.sellsTo || "").trim());
    g.isSeller = seller;
    if (g.preview || g.example) return;
    var t = String(g.tag || "").trim();
    if (t === "Founding Group" || t === "Founding Seller" || !t) {
      if (seller) g.tag = "Founding Seller";
      else if (t === "Founding Seller") g.tag = "Founding Group";
    }
  }
  (window.LIVE_GROUPS || []).forEach(normalize);
  // Previews keep their Preview label.
  (window.PREVIEW_GROUPS || []).forEach(normalize);
})();
