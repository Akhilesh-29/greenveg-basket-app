# GREENVEG BASKET — WhatsApp Ordering Website

A fast, mobile-first, single-page React + Vite + Tailwind CSS website for **GREENVEG BASKET**, a local store selling fresh fruits, vegetables, leafy greens, dairy, and daily home essentials with one-tap WhatsApp ordering, home delivery, and store pickup.

---

## Project Structure

```text
greenveg-basket/
├── index.html                  # SEO meta tags, Open Graph, Schema.org LocalBusiness JSON-LD
├── public/
│   ├── favicon.svg
│   └── images/
│       ├── hero-produce.jpg    # Hero banner image (replace with your own store/produce photo)
│       └── products/           # Product images (replace SVGs with your own .jpg/.webp photos)
└── src/
    ├── config.js               # Business name, WhatsApp number, address, timings, delivery rules, GA ID
    ├── data/
    │   ├── products.json       # Product catalog (name, category, unit, price, inStock, image)
    │   └── offers.json         # Today's Offers banner strip items
    ├── i18n/
    │   └── translations.js     # Multilingual dictionary (English + Kannada toggle ready)
    ├── utils/
    │   ├── whatsapp.js         # Builds https://wa.me/<number>?text=... order links
    │   └── analytics.js        # Google Analytics (GA4) placeholder hook
    ├── components/             # Modular sections (Header, Hero, HowToOrder, Products, Basket, etc.)
    └── App.jsx
```

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start the development server:**
   ```bash
   npm run dev
   ```

3. **Build for production:**
   ```bash
   npm run build
   ```

---

## How to Customize (Before Going Live)

### 1. Update WhatsApp Number, Address, Timings & Delivery Rules
Open `src/config.js` and edit:
- `whatsappNumber`: Replace `'91XXXXXXXXXX'` with your WhatsApp Business number (country code + number, **no `+` or spaces**, e.g. `'919876543210'`).
- `phoneDisplay` & `phoneHref`: Your customer call number.
- `address` & `googleMapsEmbedUrl`: Your store address and Google Maps embed link.
- `timings`, `deliveryAreas`, `deliveryCharge`, `freeDeliveryThreshold`, `minimumOrder`.
- `googleAnalyticsId`: Add your GA4 Measurement ID (e.g. `'G-XXXXXXXXXX'`) to enable tracking.

### 2. Edit Products, Prices & Availability
Open `src/data/products.json`. Each item looks like:
```json
{
  "id": "veg-tomato",
  "name": "Nati Tomatoes",
  "category": "Vegetables",
  "unit": "1 kg",
  "price": 38,
  "inStock": true,
  "badge": "Daily Essential",
  "image": "/images/products/tomato.svg"
}
```
- Change `price` to update today's rate.
- Set `"inStock": false` to mark an item **Out of Stock** (disables the Add button automatically).
- Update `todaysAvailabilityNote` in `src/config.js` for your daily morning stock note.

### 3. Update Today's Offers
Edit `src/data/offers.json` to change the promotional banner deals.

### 4. Replace Placeholder Images
- Hero image: Replace `public/images/hero-produce.jpg`.
- Product images: Drop your `.jpg` or `.webp` photos into `public/images/products/` and update the `"image"` path in `src/data/products.json`.

---

## Deployment

### Option A: Deploy to Vercel
1. Push this folder to a GitHub repository (or install Vercel CLI: `npm i -g vercel`).
2. Import the repo on [vercel.com](https://vercel.com) or run `vercel` in the project directory.
3. Framework preset: **Vite**, Build Command: `npm run build`, Output Directory: `dist`.

### Option B: Deploy to Netlify
1. Push this folder to GitHub (or drag-and-drop the `dist/` folder after running `npm run build`).
2. On [netlify.com](https://netlify.com), click **Add new site -> Import an existing project**.
3. Build command: `npm run build`, Publish directory: `dist`.
