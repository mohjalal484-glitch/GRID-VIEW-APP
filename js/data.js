// Seeded demo data, neighborhood coordinates, categories, and SVG gadget artwork.
window.GridViewData = (() => {
  const MAX_RADIUS_KM = 15;

  const CATEGORIES = [
    "All",
    "Saved",
    "Cameras & Optics",
    "Drones & Action",
    "Gaming & VR",
    "Tablets & Study",
    "Projectors & Screens",
    "Audio & Studio",
    "Smart Tools",
    "Camping & Power"
  ];

  const LOCATIONS = [
    { name: "Indiranagar, Bengaluru", lat: 12.9784, lng: 77.6408 },
    { name: "Koramangala, Bengaluru", lat: 12.9352, lng: 77.6245 },
    { name: "HSR Layout, Bengaluru", lat: 12.9121, lng: 77.6446 },
    { name: "Jayanagar, Bengaluru", lat: 12.9308, lng: 77.5838 },
    { name: "Malleshwaram, Bengaluru", lat: 13.0031, lng: 77.5643 },
    { name: "Whitefield, Bengaluru", lat: 12.9698, lng: 77.7500 },
    { name: "Electronic City, Bengaluru", lat: 12.8399, lng: 77.6770 }
  ];

  // Demo password for seeded accounts: "GridView@2026"
  const USERS = [
    {
      id: "u1",
      name: "Aarav Rao",
      email: "aarav.rao@campus.edu",
      passwordHash: "demo_aarav",
      initials: "AR",
      area: "Indiranagar, Bengaluru",
      lat: 12.9784,
      lng: 77.6408,
      rating: 4.9,
      trustScore: 98,
      damagePoints: 0,
      damageHistory: [],
      verified: true,
      idProof: {
        verified: true,
        type: "College Student ID",
        maskedNumber: "•••• 4821",
        submittedAt: "2026-11-15"
      },
      privacy: {
        hideExactAddress: true,
        maskContactInfo: true,
        requireVerifiedRenters: true
      }
    },
    {
      id: "u2",
      name: "Meera Nair",
      email: "meera.nair@campus.edu",
      passwordHash: "demo_meera",
      initials: "MN",
      area: "Koramangala, Bengaluru",
      lat: 12.9352,
      lng: 77.6245,
      rating: 4.8,
      trustScore: 95,
      damagePoints: 1,
      damageHistory: [
        { date: "2026-10-18", points: 1, reason: "Minor tripod mount scuff (resolved)", gadgetTitle: "GoPro HERO12 Black" }
      ],
      verified: true,
      idProof: {
        verified: true,
        type: "Driving License",
        maskedNumber: "•••• 9034",
        submittedAt: "2026-11-10"
      },
      privacy: {
        hideExactAddress: true,
        maskContactInfo: true,
        requireVerifiedRenters: true
      }
    },
    {
      id: "u3",
      name: "Rohan Verma",
      email: "rohan.verma@campus.edu",
      passwordHash: "demo_rohan",
      initials: "RV",
      area: "HSR Layout, Bengaluru",
      lat: 12.9121,
      lng: 77.6446,
      rating: 4.9,
      trustScore: 99,
      damagePoints: 0,
      damageHistory: [],
      verified: true,
      idProof: {
        verified: true,
        type: "National ID",
        maskedNumber: "•••• 6172",
        submittedAt: "2026-11-02"
      },
      privacy: {
        hideExactAddress: true,
        maskContactInfo: true,
        requireVerifiedRenters: true
      }
    },
    {
      id: "u4",
      name: "Diya Kulkarni",
      email: "diya.k@campus.edu",
      passwordHash: "demo_diya",
      initials: "DK",
      area: "Whitefield, Bengaluru",
      lat: 12.9698,
      lng: 77.7500,
      rating: 4.7,
      trustScore: 92,
      damagePoints: 0,
      damageHistory: [],
      verified: true,
      idProof: {
        verified: false,
        type: "",
        maskedNumber: "",
        submittedAt: ""
      },
      privacy: {
        hideExactAddress: true,
        maskContactInfo: true,
        requireVerifiedRenters: true
      }
    }
  ];

  const ARTWORK = {
    "Cameras & Optics": `
      <svg class="gadget-art" viewBox="0 0 180 120" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="camBody" x1="24" y1="34" x2="156" y2="106" gradientUnits="userSpaceOnUse">
            <stop stop-color="#334155"/><stop offset="1" stop-color="#0F172A"/>
          </linearGradient>
          <radialGradient id="camLens" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(96 70) rotate(45) scale(28)">
            <stop stop-color="#6366F1"/><stop offset="0.55" stop-color="#1E1B4B"/><stop offset="1" stop-color="#020617"/>
          </radialGradient>
        </defs>
        <ellipse cx="90" cy="110" rx="58" ry="5" fill="#0F172A" fill-opacity="0.14"/>
        <rect x="24" y="34" width="132" height="72" rx="14" fill="url(#camBody)" stroke="#475569" stroke-width="1.5"/>
        <path d="M60 34L70 20H110L120 34H60Z" fill="#334155" stroke="#475569" stroke-width="1.2"/>
        <rect x="128" y="27" width="14" height="7" rx="3" fill="#94A3B8"/>
        <circle cx="96" cy="70" r="28" fill="#0F172A" stroke="#818CF8" stroke-width="3.5"/>
        <circle cx="96" cy="70" r="21" fill="url(#camLens)" stroke="#38BDF8" stroke-opacity="0.35" stroke-width="1.5"/>
        <circle cx="96" cy="70" r="10" fill="#090D16"/>
        <circle cx="103" cy="63" r="5" fill="#E0E7FF" fill-opacity="0.72"/>
        <circle cx="88" cy="77" r="2.5" fill="#38BDF8" fill-opacity="0.55"/>
        <rect x="35" y="45" width="18" height="7" rx="3.5" fill="#38BDF8"/>
        <circle cx="142" cy="46" r="3.5" fill="#EF4444"/>
      </svg>`,
    "Drones & Action": `
      <svg class="gadget-art" viewBox="0 0 180 120" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="90" cy="108" rx="60" ry="5" fill="#0F172A" fill-opacity="0.14"/>
        <line x1="42" y1="36" x2="138" y2="84" stroke="#334155" stroke-width="6.5" stroke-linecap="round"/>
        <line x1="138" y1="36" x2="42" y2="84" stroke="#334155" stroke-width="6.5" stroke-linecap="round"/>
        <rect x="66" y="43" width="48" height="34" rx="12" fill="#1E293B" stroke="#475569" stroke-width="1.5"/>
        <circle cx="90" cy="60" r="9" fill="#0F172A" stroke="#38BDF8" stroke-width="2.5"/>
        <circle cx="92" cy="58" r="3" fill="#E0F2FE" fill-opacity="0.8"/>
        <ellipse cx="42" cy="36" rx="23" ry="6.5" fill="#818CF8" fill-opacity="0.35" stroke="#6366F1" stroke-width="2"/>
        <ellipse cx="138" cy="36" rx="23" ry="6.5" fill="#818CF8" fill-opacity="0.35" stroke="#6366F1" stroke-width="2"/>
        <ellipse cx="42" cy="84" rx="23" ry="6.5" fill="#818CF8" fill-opacity="0.35" stroke="#6366F1" stroke-width="2"/>
        <ellipse cx="138" cy="84" rx="23" ry="6.5" fill="#818CF8" fill-opacity="0.35" stroke="#6366F1" stroke-width="2"/>
        <circle cx="42" cy="36" r="3.5" fill="#38BDF8"/>
        <circle cx="138" cy="36" r="3.5" fill="#38BDF8"/>
        <circle cx="42" cy="84" r="3.5" fill="#38BDF8"/>
        <circle cx="138" cy="84" r="3.5" fill="#38BDF8"/>
      </svg>`,
    "Gaming & VR": `
      <svg class="gadget-art" viewBox="0 0 180 120" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="90" cy="105" rx="56" ry="5" fill="#0F172A" fill-opacity="0.14"/>
        <rect x="28" y="34" width="124" height="56" rx="22" fill="#1E293B" stroke="#475569" stroke-width="1.5"/>
        <rect x="40" y="43" width="100" height="36" rx="14" fill="#1E1B4B" stroke="#6366F1" stroke-opacity="0.45" stroke-width="1.5"/>
        <path d="M74 79C80 71 100 71 106 79" stroke="#090D16" stroke-width="6" stroke-linecap="round"/>
        <circle cx="66" cy="61" r="9" fill="#38BDF8" fill-opacity="0.65"/>
        <circle cx="114" cy="61" r="9" fill="#38BDF8" fill-opacity="0.65"/>
        <path d="M46 49H74" stroke="#A5B4FC" stroke-opacity="0.4" stroke-width="2" stroke-linecap="round"/>
        <rect x="16" y="52" width="14" height="20" rx="5" fill="#475569"/>
        <rect x="150" y="52" width="14" height="20" rx="5" fill="#475569"/>
      </svg>`,
    "Tablets & Study": `
      <svg class="gadget-art" viewBox="0 0 180 120" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="90" cy="106" rx="52" ry="5" fill="#0F172A" fill-opacity="0.14"/>
        <rect x="34" y="21" width="96" height="76" rx="11" fill="#0F172A" stroke="#475569" stroke-width="1.6"/>
        <rect x="42" y="29" width="80" height="60" rx="5" fill="#1E1B4B"/>
        <path d="M54 67L72 48L85 60L108 38" stroke="#38BDF8" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="108" cy="38" r="3.5" fill="#A5B4FC"/>
        <rect x="139" y="26" width="8" height="64" rx="4" fill="#4F46E5"/>
        <path d="M139 88L143 99L147 88H139Z" fill="#E2E8F0"/>
      </svg>`,
    "Projectors & Screens": `
      <svg class="gadget-art" viewBox="0 0 180 120" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="78" cy="102" rx="48" ry="5" fill="#0F172A" fill-opacity="0.14"/>
        <path d="M126 58L168 32V88L126 62V58Z" fill="#38BDF8" fill-opacity="0.24"/>
        <rect x="26" y="38" width="102" height="48" rx="11" fill="#1E293B" stroke="#475569" stroke-width="1.5"/>
        <circle cx="104" cy="62" r="15" fill="#090D16" stroke="#818CF8" stroke-width="3"/>
        <circle cx="104" cy="62" r="7.5" fill="#38BDF8"/>
        <circle cx="107" cy="59" r="2.5" fill="#FFFFFF" fill-opacity="0.8"/>
        <rect x="38" y="51" width="38" height="4" rx="2" fill="#475569"/>
        <rect x="38" y="60" width="38" height="4" rx="2" fill="#475569"/>
        <rect x="38" y="69" width="26" height="4" rx="2" fill="#475569"/>
      </svg>`,
    "Audio & Studio": `
      <svg class="gadget-art" viewBox="0 0 180 120" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="90" cy="110" rx="34" ry="4" fill="#0F172A" fill-opacity="0.14"/>
        <rect x="70" y="19" width="40" height="59" rx="20" fill="#1E293B" stroke="#475569" stroke-width="1.5"/>
        <rect x="76" y="27" width="28" height="29" rx="14" fill="#4F46E5"/>
        <line x1="78" y1="37" x2="102" y2="37" stroke="#C7D2FE" stroke-width="2"/>
        <line x1="78" y1="45" x2="102" y2="45" stroke="#C7D2FE" stroke-width="2"/>
        <path d="M56 54C56 72.7777 71.2223 88 90 88C108.778 88 124 72.7777 124 54" stroke="#334155" stroke-width="5" stroke-linecap="round"/>
        <line x1="90" y1="88" x2="90" y2="102" stroke="#334155" stroke-width="5"/>
        <rect x="66" y="100" width="48" height="6" rx="3" fill="#0F172A"/>
      </svg>`,
    "Smart Tools": `
      <svg class="gadget-art" viewBox="0 0 180 120" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="86" cy="109" rx="46" ry="4.5" fill="#0F172A" fill-opacity="0.14"/>
        <rect x="44" y="34" width="84" height="28" rx="8" fill="#1E293B" stroke="#475569" stroke-width="1.5"/>
        <rect x="128" y="41" width="24" height="14" rx="3" fill="#64748B"/>
        <rect x="152" y="45" width="14" height="6" rx="2" fill="#94A3B8"/>
        <path d="M60 62H84L78 98H54L60 62Z" fill="#334155"/>
        <rect x="48" y="94" width="38" height="12" rx="4" fill="#4F46E5"/>
        <rect x="58" y="42" width="34" height="10" rx="4" fill="#38BDF8"/>
      </svg>`,
    "Camping & Power": `
      <svg class="gadget-art" viewBox="0 0 180 120" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="90" cy="107" rx="54" ry="5" fill="#0F172A" fill-opacity="0.14"/>
        <path d="M62 34C62 27.3726 67.3726 22 74 22H106C112.627 22 118 27.3726 118 34V38H62V34Z" stroke="#334155" stroke-width="6"/>
        <rect x="38" y="38" width="104" height="64" rx="12" fill="#1E293B" stroke="#475569" stroke-width="1.5"/>
        <rect x="52" y="52" width="46" height="24" rx="6" fill="#0F172A" stroke="#10B981" stroke-width="2"/>
        <path d="M77 57L70 65H76L73 71L82 62H76L77 57Z" fill="#10B981"/>
        <circle cx="118" cy="58" r="6" fill="#38BDF8"/>
        <circle cx="118" cy="76" r="6" fill="#818CF8"/>
      </svg>`
  };

  function addDaysIso(offsetDays) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  const INITIAL_GADGETS = [
    {
      id: "g1",
      title: "Sony Alpha a6400 + 18-135mm Lens",
      category: "Cameras & Optics",
      pricePerDay: 650,
      retailPrice: 89990,
      deposit: 3000,
      maxDays: 30,
      location: "Koramangala, Bengaluru",
      lat: 12.9352,
      lng: 77.6245,
      condition: "Like New",
      idleFrequency: "Used 1x every 2 months",
      description:
        "Bought for a Ladakh trip and mostly sits in my dry cabinet. Great for college fests, short films, and weekend travel.",
      accessories: ["18-135mm OSS Lens", "2 Batteries", "128GB UHS-I SD Card", "Sling Bag"],
      ownerId: "u2",
      rating: 4.9,
      reviewCount: 14,
      isActive: true,
      featuredScore: 98,
      imageData: null,
      reviews: [
        { author: "Rohan V.", rating: 5, text: "Super clean sensor and extra battery lasted all day at our hackathon." }
      ]
    },
    {
      id: "g2",
      title: "DJI Mini 3 Pro Fly More Combo",
      category: "Drones & Action",
      pricePerDay: 900,
      retailPrice: 82000,
      deposit: 4500,
      maxDays: 14,
      location: "HSR Layout, Bengaluru",
      lat: 12.9121,
      lng: 77.6446,
      condition: "Excellent",
      idleFrequency: "Used ~4x/year",
      description:
        "Under 250g foldable 4K drone. I only fly it on vacations, so happy to rent it out for campus events and architectural projects.",
      accessories: ["DJI RC Screen Controller", "3 Intelligent Batteries", "ND Filter Set", "Carrying Case"],
      ownerId: "u3",
      rating: 4.8,
      reviewCount: 9,
      isActive: true,
      featuredScore: 95,
      imageData: null,
      reviews: [
        { author: "Aarav R.", rating: 5, text: "All three batteries were charged and the ND filters were super helpful." }
      ]
    },
    {
      id: "g3",
      title: "Meta Quest 3 (128GB) VR Headset",
      category: "Gaming & VR",
      pricePerDay: 550,
      retailPrice: 54990,
      deposit: 2500,
      maxDays: 21,
      location: "Indiranagar, Bengaluru",
      lat: 12.9784,
      lng: 77.6408,
      condition: "Like New",
      idleFrequency: "Used on rare weekends",
      description:
        "Mixed-reality VR headset with Elite Strap. Ideal for game-dev demos, VR college showcases, or weekend gaming with friends.",
      accessories: ["2 Touch Plus Controllers", "Elite Comfort Strap", "USB-C Link Cable", "Silicone Cover"],
      ownerId: "u1",
      rating: 4.9,
      reviewCount: 11,
      isActive: true,
      featuredScore: 93,
      imageData: null,
      reviews: [
        { author: "Diya K.", rating: 5, text: "Used it for our HCI lab demo. Link cable worked out of the box." }
      ]
    },
    {
      id: "g4",
      title: "XGIMI Halo+ Portable 1080p Projector",
      category: "Projectors & Screens",
      pricePerDay: 500,
      retailPrice: 69990,
      deposit: 2000,
      maxDays: 14,
      location: "Jayanagar, Bengaluru",
      lat: 12.9308,
      lng: 77.5838,
      condition: "Excellent",
      idleFrequency: "Used once a month",
      description:
        "Built-in battery lasts 2.5 hours with auto-keystone and Harman Kardon speakers. Awesome for hostel movie nights or pitch presentations.",
      accessories: ["Mini Tripod", "HDMI Cable", "Bluetooth Remote", "Hard Travel Case"],
      ownerId: "u2",
      rating: 4.7,
      reviewCount: 8,
      isActive: true,
      featuredScore: 90,
      imageData: null,
      reviews: []
    },
    {
      id: "g5",
      title: "iPad Air M2 + Apple Pencil Pro",
      category: "Tablets & Study",
      pricePerDay: 480,
      retailPrice: 68900,
      deposit: 2500,
      maxDays: 30,
      location: "Koramangala, Bengaluru",
      lat: 12.9352,
      lng: 77.6245,
      condition: "Like New",
      idleFrequency: "Idle during semester breaks",
      description:
        "Paperlike screen protector applied. Perfect for UI wireframing, Procreate illustrations, or exam prep sprints.",
      accessories: ["Apple Pencil Pro", "Magnetic Folio Case", "USB-C Charger"],
      ownerId: "u2",
      rating: 4.9,
      reviewCount: 7,
      isActive: true,
      featuredScore: 92,
      imageData: null,
      reviews: []
    },
    {
      id: "g6",
      title: "Rode NT-USB+ Studio Microphone Kit",
      category: "Audio & Studio",
      pricePerDay: 300,
      retailPrice: 17500,
      deposit: 1200,
      maxDays: 30,
      location: "Koramangala, Bengaluru",
      lat: 12.9352,
      lng: 77.6245,
      condition: "Like New",
      idleFrequency: "Idle between semesters",
      description:
        "Plug-and-play condenser mic with pop shield and boom arm. Great for recording podcasts, voiceovers, and project demo videos.",
      accessories: ["Desk Boom Arm", "Pop Filter", "3m USB-C Cable"],
      ownerId: "u2",
      rating: 4.8,
      reviewCount: 6,
      isActive: true,
      featuredScore: 86,
      imageData: null,
      reviews: []
    },
    {
      id: "g7",
      title: "Bosch GSB 18V Cordless Drill & Bit Set",
      category: "Smart Tools",
      pricePerDay: 250,
      retailPrice: 12990,
      deposit: 1000,
      maxDays: 14,
      location: "HSR Layout, Bengaluru",
      lat: 12.9121,
      lng: 77.6446,
      condition: "Good",
      idleFrequency: "Used only during moves",
      description:
        "Powerful cordless hammer drill with 40-piece wood/masonry/metal bit kit. Perfect for DIY furniture, robotics builds, and prototyping.",
      accessories: ["2x 18V Batteries", "Fast Charger", "40-Piece Bit Case"],
      ownerId: "u3",
      rating: 4.6,
      reviewCount: 5,
      isActive: true,
      featuredScore: 82,
      imageData: null,
      reviews: []
    },
    {
      id: "g8",
      title: "EcoFlow River 2 Portable Power Station",
      category: "Camping & Power",
      pricePerDay: 700,
      retailPrice: 28900,
      deposit: 3000,
      maxDays: 14,
      location: "Whitefield, Bengaluru",
      lat: 12.9698,
      lng: 77.7500,
      condition: "Like New",
      idleFrequency: "Used 2x/year for treks",
      description:
        "256Wh LiFePO4 battery with AC wall outlets and 100W USB-C PD. Great for off-grid shoots (in Whitefield — ~12km from Indiranagar, >15km from Jayanagar!).",
      accessories: ["AC Charging Cable", "Car Adapter", "60W Solar Panel (optional)"],
      ownerId: "u4",
      rating: 4.9,
      reviewCount: 7,
      isActive: true,
      featuredScore: 88,
      imageData: null,
      reviews: []
    },
    {
      id: "g9",
      title: "GoPro HERO12 Black Creator Kit",
      category: "Drones & Action",
      pricePerDay: 450,
      retailPrice: 44990,
      deposit: 2000,
      maxDays: 21,
      location: "Indiranagar, Bengaluru",
      lat: 12.9784,
      lng: 77.6408,
      condition: "Excellent",
      idleFrequency: "Sits in drawer on weekdays",
      description:
        "Waterproof 5.3K action camera with Volta battery grip and chest mount. Ready for treks, cycling, and club events.",
      accessories: ["Volta Tripod Grip", "Chest & Helmet Mounts", "64GB Card"],
      ownerId: "u1",
      rating: 4.8,
      reviewCount: 10,
      isActive: true,
      featuredScore: 89,
      imageData: null,
      reviews: []
    },
    {
      id: "g10",
      title: "Nintendo Switch OLED Party Pack",
      category: "Gaming & VR",
      pricePerDay: 420,
      retailPrice: 34990,
      deposit: 2000,
      maxDays: 14,
      location: "Electronic City, Bengaluru",
      lat: 12.8399,
      lng: 77.6770,
      condition: "Like New",
      idleFrequency: "Used only during holidays",
      description:
        "7-inch OLED console with 4 Joy-Cons, Mario Kart 8, and Super Smash Bros. Located in Electronic City (~16km from Indiranagar — tests 15km geo-fence!).",
      accessories: ["4 Joy-Cons", "TV Dock + HDMI", "Mario Kart 8 & Smash Bros", "Travel Case"],
      ownerId: "u3",
      rating: 4.9,
      reviewCount: 12,
      isActive: true,
      featuredScore: 94,
      imageData: null,
      reviews: []
    }
  ];

  const INITIAL_BOOKINGS = [
    {
      id: "b1",
      gadgetId: "g1",
      renterId: "u1",
      ownerId: "u2",
      startDate: addDaysIso(3),
      endDate: addDaysIso(5),
      days: 3,
      dailyRate: 650,
      discount: 0,
      serviceFee: 156,
      deposit: 3000,
      totalCost: 2106,
      handoverPin: "4829",
      renterIdSummary: "College Student ID •••• 4821",
      damageReport: null,
      status: "Confirmed",
      createdAt: addDaysIso(-1)
    },
    {
      id: "b2",
      gadgetId: "g3",
      renterId: "u2",
      ownerId: "u1",
      startDate: addDaysIso(2),
      endDate: addDaysIso(6),
      days: 5,
      dailyRate: 550,
      discount: 413,
      serviceFee: 187,
      deposit: 2500,
      totalCost: 2524,
      handoverPin: "7315",
      renterIdSummary: "Driving License •••• 9034",
      damageReport: null,
      status: "Pending",
      createdAt: addDaysIso(0)
    }
  ];

  const INITIAL_SAVED = ["g1", "g2", "g5"];

  const INITIAL_MESSAGES = {
    g1: [
      {
        id: "m1",
        senderId: "u1",
        text: "Hi Meera! Does the a6400 come with an ND filter or just the 18-135mm lens?",
        time: "10:15 AM"
      },
      {
        id: "m2",
        senderId: "u2",
        text: "Just the 18-135mm lens, 2 batteries, and a 128GB SD card. Happy to meet near Koramangala 4th Block!",
        time: "10:18 AM"
      }
    ]
  };

  return {
    MAX_RADIUS_KM,
    CATEGORIES,
    LOCATIONS,
    USERS,
    ARTWORK,
    INITIAL_GADGETS,
    INITIAL_BOOKINGS,
    INITIAL_SAVED,
    INITIAL_MESSAGES
  };
})();
