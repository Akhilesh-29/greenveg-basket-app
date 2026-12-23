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
  // Supported theme keys: 'default' | 'diwali' | 'sankranti' | 'ugadi' | 'christmas' | 'independence'
  festivalTheme: {
    key: 'default',
    badge: '6 AM Farm Harvest',
    title: 'Fresh Vegetables & Fruits Delivered Today',
    subtitle: 'Free home delivery on orders ₹399+',
  },

  // Theme palettes for unified flagship header + hero + Bento canvas
  themePalettes: {
    default: {
      top: '#1B7F3B',
      mid: '#166A31',
      bottom: '#0F4C22',
      cardBg: 'rgba(13, 61, 28, 0.85)',
      badgeBg: 'bg-amber-300 text-[#143D22]',
      pillBg: 'bg-[#22C55E] text-[#0D3D1C]',
      decor: null,
    },
    christmas: {
      top: '#8B0D1D',
      mid: '#780B18',
      bottom: '#560711',
      cardBg: 'rgba(69, 6, 14, 0.90)',
      badgeBg: 'bg-white text-[#8B0D1D]',
      pillBg: 'bg-[#22C55E] text-[#0D3D1C]',
      decor: 'snow',
    },
    diwali: {
      top: '#7C2D12',
      mid: '#9A3412',
      bottom: '#5C1F0A',
      cardBg: 'rgba(69, 26, 3, 0.88)',
      badgeBg: 'bg-amber-300 text-[#451A03]',
      pillBg: 'bg-amber-300 text-[#451A03]',
      decor: 'sparkle',
    },
    sankranti: {
      top: '#15803D',
      mid: '#B45309',
      bottom: '#7C2D12',
      cardBg: 'rgba(20, 61, 34, 0.85)',
      badgeBg: 'bg-white text-[#9A3412]',
      pillBg: 'bg-amber-300 text-[#143D22]',
      decor: 'sparkle',
    },
    ugadi: {
      top: '#166534',
      mid: '#15803D',
      bottom: '#0F4C22',
      cardBg: 'rgba(13, 61, 28, 0.85)',
      badgeBg: 'bg-amber-300 text-[#143D22]',
      pillBg: 'bg-amber-300 text-[#143D22]',
      decor: 'sparkle',
    },
    independence: {
      top: '#EA580C',
      mid: '#1B7F3B',
      bottom: '#1E3A8A',
      cardBg: 'rgba(20, 61, 34, 0.85)',
      badgeBg: 'bg-white text-[#143D22]',
      pillBg: 'bg-amber-300 text-[#143D22]',
      decor: 'sparkle',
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
