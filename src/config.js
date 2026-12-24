/**
 * GREENVEG BASKET — Store Configuration
 * -------------------------------------
 * Edit this file to update your business name, WhatsApp number, address,
 * store timings, delivery areas, charges, and analytics ID without touching
 * any React components.
 */

const config = {
  // Business Identity
  businessName: 'GREENVEG BASKET',
  tagline: 'Farm-Fresh Produce & Daily Essentials',
  currencySymbol: '₹',

  // WhatsApp Business Number (country code + number, NO '+' or spaces)
  // Example for India: '919876543210'
  whatsappNumber: '919916397388',

  // Display phone number for calling / footer
  phoneDisplay: '+91 XXXXX XXXXX',
  phoneHref: 'tel:+91XXXXXXXXX',
  email: 'hello@greenvegbasket.in',

  // Store Address & Pickup Info
  address: {
    line1: 'Shop 12, Green Market Road',
    line2: 'Near Lotus Circle, Indiranagar',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560038',
    full: 'Shop 12, Green Market Road, Near Lotus Circle, Indiranagar, Bengaluru - 560038',
  },

  // Google Maps Embed URL (Replace with your actual Google Maps Share -> Embed HTML src)
  googleMapsEmbedUrl:
    'https://www.google.com/maps?q=Indiranagar,Bengaluru,Karnataka&output=embed',
  googleMapsLink: 'https://maps.google.com/?q=Indiranagar,Bengaluru,Karnataka',
  // Optional Google Maps Geocoding API key for exact Indian street/cross/pincode lookup
  googleMapsApiKey: '',

  // Store & Delivery Timings
  timings: {
    storeHours: '7:00 AM – 9:00 PM (Open All 7 Days)',
    pickupHours: '7:30 AM – 8:45 PM',
    deliverySlots: [
      'Morning Slot: 7:30 AM – 10:30 AM',
      'Afternoon Slot: 12:00 PM – 3:00 PM',
      'Evening Slot: 5:00 PM – 8:30 PM',
    ],
    sameDayCutoff: 'Order before 7:30 PM for same-day delivery',
  },

  // Delivery Areas (neighborhoods / pin codes you serve)
  deliveryAreas: [
    'Indiranagar',
    'HAL 2nd & 3rd Stage',
    'Domlur',
    'Jeevan Bima Nagar',
    'Ulsoor',
    'CV Raman Nagar',
    'Koramangala (1st–4th Block)',
  ],

  // Pricing & Order Rules
  deliveryCharge: 25, // Flat delivery fee in ₹
  freeDeliveryThreshold: 399, // Free delivery on orders ≥ ₹399
  minimumOrder: 149, // Minimum order value for home delivery in ₹

  // Today's Availability Note (shown above the product grid)
  todaysAvailabilityNote:
    "Today's availability: Fresh morning stock arrived at 6:30 AM. Leafy greens and seasonal fruits are limited — order early!",

  // Default Home Hero & Festival Theme (can also be overridden live via Sanity `homeTheme`)
  // Supported theme keys: default, christmas, newyear, sankranti, independence, holi, ugadi, ganesh, diwali, offer, winter, rainy, summer, spring, autumn, storm
  festivalTheme: {
    key: 'default',
    badge: '6 AM Farm Harvest',
    title: 'Farm-Fresh Produce in 15–30 Mins',
    subtitle: 'Zero middlemen · Quality checked every morning',
    animationStyle: 'auto',
  },

  // Theme palettes for unified flagship header + luxury hero + theme-adaptive search bar
  themePalettes: {
    default: {
      top: '#062315',
      mid: '#0F4C2B',
      bottom: '#176B3E',
      cardBg: 'rgba(13, 61, 28, 0.85)',
      badgeBg: 'bg-gradient-to-r from-[#F5C451] to-[#FDE68A] text-[#1A1205]',
      pillBg: 'bg-[#22C55E] text-[#0D3D1C]',
      emblemIcon: '🥬',
      emblemTag: 'Farm Direct',
      particles: [],
      search: { accent: '#144A29', bg: '#E8F5EC', border: 'rgba(232,200,114,0.55)', tag: 'Farm Fresh', placeholder: 'Search "tomatoes", "palak", "milk"...' },
    },
    christmas: {
      top: '#0D2E1D',
      mid: '#4F0E1B',
      bottom: '#7A1628',
      cardBg: 'rgba(69, 6, 14, 0.90)',
      badgeBg: 'bg-gradient-to-r from-[#F5C451] to-[#FDE68A] text-[#1A1205]',
      pillBg: 'bg-[#22C55E] text-[#0D3D1C]',
      emblemIcon: '🎄',
      emblemTag: 'Festive Pick',
      particles: ['❄️', '✨', '❄️', '⭐'],
      search: { accent: '#7A1628', bg: '#FEE2E2', border: 'rgba(243,208,120,0.75)', tag: 'Festive', placeholder: 'Search "strawberries", "cream", "grapes"...' },
    },
    newyear: {
      top: '#090D1A',
      mid: '#141C36',
      bottom: '#1E294E',
      cardBg: 'rgba(20, 28, 54, 0.90)',
      badgeBg: 'bg-gradient-to-r from-[#F5C451] to-[#FDE68A] text-[#1A1205]',
      pillBg: 'bg-amber-300 text-[#141C36]',
      emblemIcon: '🥂',
      emblemTag: 'Party Edit',
      particles: ['✨', '🎉', '⭐', '🎊'],
      search: { accent: '#1E294E', bg: '#E0E7FF', border: 'rgba(245,215,142,0.8)', tag: 'Party Edit', placeholder: 'Search "exotic fruits", "lettuce", "cheese"...' },
    },
    diwali: {
      top: '#1E0B24',
      mid: '#4A123B',
      bottom: '#701A3B',
      cardBg: 'rgba(74, 18, 59, 0.90)',
      badgeBg: 'bg-gradient-to-r from-[#F5C451] to-[#FDE68A] text-[#1A1205]',
      pillBg: 'bg-amber-300 text-[#451A03]',
      emblemIcon: '🪔',
      emblemTag: 'Royale Edit',
      particles: ['✨', '🪔', '✨', '🌟'],
      search: { accent: '#4A123B', bg: '#FEF3C7', border: 'rgba(251,191,36,0.85)', tag: 'Diwali', placeholder: 'Search "flowers", "saffron", "sweets prep"...' },
    },
    sankranti: {
      top: '#3E1F0D',
      mid: '#7C3F13',
      bottom: '#B46914',
      cardBg: 'rgba(62, 31, 13, 0.88)',
      badgeBg: 'bg-gradient-to-r from-[#F5C451] to-[#FEF08A] text-[#1A1205]',
      pillBg: 'bg-amber-300 text-[#3E1F0D]',
      emblemIcon: '🌾',
      emblemTag: 'Harvest Gold',
      particles: ['✨', '🌾', '🪁', '✨'],
      search: { accent: '#7C3F13', bg: '#FEF3C7', border: 'rgba(254,240,138,0.8)', tag: 'Harvest', placeholder: 'Search "sugarcane", "jaggery", "bananas"...' },
    },
    ugadi: {
      top: '#102E14',
      mid: '#1F5422',
      bottom: '#5E6B12',
      cardBg: 'rgba(16, 46, 20, 0.88)',
      badgeBg: 'bg-gradient-to-r from-[#F5C451] to-[#FDE68A] text-[#1A1205]',
      pillBg: 'bg-amber-300 text-[#143D22]',
      emblemIcon: '🥭',
      emblemTag: 'Shubh Ugadi',
      particles: ['🌸', '✨', '🍃', '🌼'],
      search: { accent: '#1F5422', bg: '#FEF9C3', border: 'rgba(250,204,21,0.8)', tag: 'Shubh', placeholder: 'Search "raw mango", "neem", "flowers"...' },
    },
    independence: {
      top: '#D95B16',
      mid: '#E2E8F0',
      bottom: '#0B4F24',
      heroOverlay: 'linear-gradient(135deg, rgba(10, 25, 62, 0.80) 0%, rgba(11, 56, 32, 0.80) 100%)',
      cardBg: 'rgba(10, 25, 62, 0.85)',
      badgeBg: 'bg-white text-[#0A193E]',
      pillBg: 'bg-amber-300 text-[#143D22]',
      emblemIcon: '🇮🇳',
      emblemTag: 'Farm Pride',
      particles: ['🧡', '🤍', '💚', '✨'],
      search: { accent: '#0A193E', bg: '#E0F2FE', border: 'rgba(255,153,51,0.85)', tag: 'Local Pride', placeholder: 'Search "nati tomatoes", "carrots", "greens"...' },
    },
    holi: {
      top: '#1E1B4B',
      mid: '#581C87',
      bottom: '#9D174D',
      cardBg: 'rgba(30, 27, 75, 0.88)',
      badgeBg: 'bg-gradient-to-r from-[#FDE047] to-[#FDE68A] text-[#1A1205]',
      pillBg: 'bg-pink-300 text-[#3B0764]',
      emblemIcon: '🎨',
      emblemTag: 'Holi Special',
      particles: ['🟣', '🟡', '🩷', '🟢'],
      search: { accent: '#701A75', bg: '#FCE7F3', border: 'rgba(253,224,71,0.8)', tag: 'Holi Picks', placeholder: 'Search "mangoes", "milk", "dry fruits"...' },
    },
    ganesh: {
      top: '#450A0A',
      mid: '#7F1D1D',
      bottom: '#B91C1C',
      cardBg: 'rgba(69, 10, 10, 0.90)',
      badgeBg: 'bg-gradient-to-r from-[#FCD34D] to-[#FDE68A] text-[#450A0A]',
      pillBg: 'bg-amber-300 text-[#450A0A]',
      emblemIcon: '🌺',
      emblemTag: 'Utsav Pick',
      particles: ['🌺', '✨', '🪔', '🌼'],
      search: { accent: '#7F1D1D', bg: '#FEF3C7', border: 'rgba(252,211,77,0.85)', tag: 'Utsav', placeholder: 'Search "coconut", "bananas", "marigold"...' },
    },
    offer: {
      top: '#090D10',
      mid: '#111A22',
      bottom: '#0D3B2A',
      cardBg: 'rgba(17, 26, 34, 0.90)',
      badgeBg: 'bg-gradient-to-r from-[#4ADE80] to-[#BEF264] text-[#052E16]',
      pillBg: 'bg-[#4ADE80] text-[#052E16]',
      emblemIcon: '🏷️',
      emblemTag: 'Super Saver',
      particles: ['⚡', '✨', '🏷️', '✨'],
      search: { accent: '#0D3B2A', bg: '#DCFCE7', border: 'rgba(74,222,128,0.85)', tag: 'Flash Deal', placeholder: 'Search "combos", "deals", "under ₹49"...' },
    },
    winter: {
      top: '#0B192C',
      mid: '#163A5F',
      bottom: '#1E5B70',
      cardBg: 'rgba(11, 25, 44, 0.88)',
      badgeBg: 'bg-gradient-to-r from-[#BAE6FD] to-[#E0F2FE] text-[#0B192C]',
      pillBg: 'bg-sky-200 text-[#0B192C]',
      emblemIcon: '❄️',
      emblemTag: 'Winter Fresh',
      particles: ['❄️', '✨', '❄️', '🫧'],
      search: { accent: '#163A5F', bg: '#E0F2FE', border: 'rgba(186,230,253,0.85)', tag: 'Winter', placeholder: 'Search "green peas", "carrots", "soup"...' },
    },
    rainy: {
      top: '#0F172A',
      mid: '#134E4A',
      bottom: '#0F766E',
      cardBg: 'rgba(15, 23, 42, 0.88)',
      badgeBg: 'bg-gradient-to-r from-[#7DD3FC] to-[#A7F3D0] text-[#0F172A]',
      pillBg: 'bg-teal-200 text-[#0F172A]',
      emblemIcon: '☔',
      emblemTag: 'Rainy Day',
      particles: ['💧', '🍃', '💧', '✨'],
      search: { accent: '#134E4A', bg: '#CCFBF1', border: 'rgba(125,211,252,0.8)', tag: 'Monsoon', placeholder: 'Search "sweet corn", "ginger", "mint"...' },
    },
    summer: {
      top: '#0D4A43',
      mid: '#0F766E',
      bottom: '#B45309',
      cardBg: 'rgba(13, 74, 67, 0.88)',
      badgeBg: 'bg-gradient-to-r from-[#FDE047] to-[#FEF08A] text-[#422006]',
      pillBg: 'bg-yellow-300 text-[#422006]',
      emblemIcon: '🥥',
      emblemTag: 'Cool Oasis',
      particles: ['☀️', '🍋', '✨', '🥥'],
      search: { accent: '#0F766E', bg: '#FEF9C3', border: 'rgba(253,224,71,0.85)', tag: 'Chilled', placeholder: 'Search "watermelon", "coconut", "lemon"...' },
    },
    spring: {
      top: '#143D2B',
      mid: '#4C1D4B',
      bottom: '#831843',
      cardBg: 'rgba(76, 29, 75, 0.88)',
      badgeBg: 'bg-gradient-to-r from-[#FBCFE8] to-[#FCE7F3] text-[#500724]',
      pillBg: 'bg-pink-200 text-[#500724]',
      emblemIcon: '🌸',
      emblemTag: 'Spring Edit',
      particles: ['🌸', '🍃', '🌷', '✨'],
      search: { accent: '#4C1D4B', bg: '#FCE7F3', border: 'rgba(251,207,232,0.85)', tag: 'Spring', placeholder: 'Search "berries", "baby spinach", "roses"...' },
    },
    autumn: {
      top: '#29150E',
      mid: '#6B2D14',
      bottom: '#9A4A16',
      cardBg: 'rgba(41, 21, 14, 0.88)',
      badgeBg: 'bg-gradient-to-r from-[#FDBA74] to-[#FED7AA] text-[#431407]',
      pillBg: 'bg-orange-200 text-[#431407]',
      emblemIcon: '🍂',
      emblemTag: 'Autumn Gold',
      particles: ['🍂', '🍁', '✨', '🍎'],
      search: { accent: '#6B2D14', bg: '#FFEDD5', border: 'rgba(253,186,116,0.85)', tag: 'Autumn', placeholder: 'Search "pumpkin", "apples", "sweet potato"...' },
    },
    storm: {
      top: '#090D16',
      mid: '#1E293B',
      bottom: '#312E81',
      cardBg: 'rgba(15, 23, 42, 0.90)',
      badgeBg: 'bg-gradient-to-r from-[#93C5FD] to-[#DBEAFE] text-[#0F172A]',
      pillBg: 'bg-blue-200 text-[#0F172A]',
      emblemIcon: '⚡',
      emblemTag: 'All-Weather',
      particles: ['⚡', '💧', '✨', '💧'],
      search: { accent: '#1E293B', bg: '#DBEAFE', border: 'rgba(147,197,253,0.8)', tag: 'Express', placeholder: 'Search "milk", "bread", "daily veggies"...' },
    },
  },

  // Default 5-card Bento Showcase on Home (overridden live via Sanity `homeTheme.bentoCards`)
  bentoDefaults: [
    { pill: 'Starting ₹18', title: 'Morning Harvest', subtitle: 'Farm Direct', category: 'Vegetables', emoji: '🍅' },
    { pill: 'From ₹35', title: 'Fresh Fruits', category: 'Fruits', emoji: '🍎' },
    { pill: '6 AM Pick', title: 'Leafy Greens', category: 'Leafy Greens & Herbs', emoji: '🌿' },
    { pill: 'Daily Pure', title: 'Dairy & Paneer', category: 'Dairy and Staples', emoji: '🧀' },
    { pill: 'Pooja Fresh', title: 'Fresh Flowers', category: 'Flowers', emoji: '🌸' },
  ],

  // Default BEST DEALS shelf on Home (overridden live via Sanity `homeTheme.dealsSection`)
  dealsDefaults: {
    enabled: true,
    title: 'BEST DEALS',
    tag: 'starts at ₹18',
    maxPrice: 60,
    limit: 8,
  },

  // Configurable Homepage Shelves (reorder, rename, or add shelves here)
  homeShelves: [
    { id: 'bestsellers', title: 'Bestsellers Near You', badgeOnly: true, limit: 8 },
    { id: 'under50', title: 'Everyday Deals Under ₹50', maxPrice: 50, limit: 8 },
    { id: 'greens', title: 'Leafy Greens & Herbs', category: 'Leafy Greens', limit: 8 },
    { id: 'fruits', title: 'Fresh Fruits', category: 'Fruits', limit: 8 },
    { id: 'vegetables', title: 'Farm Vegetables', category: 'Vegetables', limit: 8 },
    { id: 'dairy', title: 'Dairy & Daily Staples', category: 'Dairy and Staples', limit: 8 },
  ],

  // Default Product Detail Page (PDP) Settings (overridden live via Sanity `pdpSettings` or per-product)
  pdpDefaults: {
    sellerName: 'GREENVEG BASKET Fresh Mart',
    sellerAddress: 'Shop 12, Green Market Road, Near Lotus Circle, Indiranagar, Bengaluru - 560038',
    fssaiLicense: '11224333000891',
    defaultOrigin: 'India',
    returnPolicy:
      'Fresh fruits & vegetables are non-returnable. If an item arrives damaged, bruised, or spoiled, apply for a free replacement from Your Orders within 2 hours of delivery.',
    returnPolicyShort: 'Non-returnable (Damage replacement available)',
    nonFoodCategories: ['Home Essentials', 'Household', 'Cleaning', 'Personal Care'],
    trustBadges: [
      { icon: '🌱', label: 'Fresh Sourced' },
      { icon: '✅', label: 'Quality Checked' },
      { icon: '🛡️', label: 'Damage Replacement' },
    ],
    extraSections: [],
  },

  // Social Links (set to '' to hide any link)
  socialLinks: {
    instagram: 'https://instagram.com/',
    facebook: 'https://facebook.com/',
  },

  // Google Analytics Measurement ID (e.g. 'G-XXXXXXXXXX'). Leave empty to disable.
  googleAnalyticsId: 'G-8VTCRKB7ZP',

  // Razorpay Publishable Key ID (Test: 'rzp_test_...' | Live: 'rzp_live_...')
  // NEVER put your Razorpay Key Secret here — keep it only in Supabase Edge Function Secrets!
  razorpay: {
    keyId: 'rzp_test_UFWWSIDZe7bRe8',
  },

  // Sanity CMS (used for live products, prices, stock, images & Today's Offers)
  sanity: {
    projectId: 'd82anw31',
    dataset: 'production',
    apiVersion: '2024-01-01',
  },

  // Supabase (used for 1-tap in-app orders, live order tracking & Owner Dashboard)
  // Paste your Project URL and anon key from Supabase -> Project Settings -> API
  supabase: {
    url: 'https://ckruaxghfkzzswqoersd.supabase.co',
    anonKey: 'sb_publishable_nP8qyyo6yKvJV_z4LpafYg_PAw4s9xh',
    ownerPin: '1234',
  },
};

export default config;
