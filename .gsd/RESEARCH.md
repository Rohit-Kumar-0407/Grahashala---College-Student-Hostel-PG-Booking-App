# RESEARCH.md — Architecture & Technical Choices

> **Status**: `COMPLETED`
> **Date**: 2026-10-25

---

## 1. MERN Architecture & Project Organization

### 1.1 Directory Structure
```
Grahashala/
├── server/                   # Express.js REST API
│   ├── config/               # DB connection, env variables, constants
│   ├── controllers/          # Business logic (products, categories, auth, submissions, admin, clicks)
│   ├── middleware/           # Auth (JWT), roles, error handling, rate limiting
│   ├── models/               # Mongoose models (User, Product, Category, Submission, Message, ClickLog)
│   ├── routes/               # API routes
│   ├── seeds/                # Seed script with 15+ curated electronic products across 4 categories
│   └── server.js             # Express app entrypoint
├── client/                   # React + Vite Frontend
│   ├── public/               # Static media, 3D video loops, device posters
│   ├── src/
│   │   ├── assets/           # Icons, logo SVG (probuy bolt-check mark)
│   │   ├── components/       # Reusable UI (Navbar, Footer, ProductCard, PriceTile, StickyPriceBar, etc.)
│   │   │   ├── common/       # Button, Badge, Modal, Accordion, Toast, Dropzone
│   │   │   ├── home/         # Hero3D, CategoryTiles, HowItWorks, FeaturedProducts, TrustStrip
│   │   │   ├── product/      # ProductHero, VideoDockScroll, SpecAccordions, PriceCompareTable
│   │   │   └── admin/        # AdminSidebar, StatCard, SchemaBuilder, DataTable
│   │   ├── context/          # AuthContext, ThemeContext, WishlistContext
│   │   ├── hooks/            # useScrollProgress, useDebounce, useProducts, useMediaQuery
│   │   ├── pages/            # Home, Products, ProductDetail, ListYourProduct, Contact, Auth, Admin, Legal
│   │   ├── services/         # API client (Axios/fetch wrappers)
│   │   ├── styles/           # Tailwind base, typography, design tokens
│   │   ├── App.jsx           # Routes definition
│   │   └── main.jsx          # Mount root
│   ├── index.html
│   ├── tailwind.config.js
│   └── vite.config.js
├── .gsd/                     # GSD project documentation & roadmap
└── package.json              # Root workspace management
```

---

## 2. Dynamic Spec Schema Architecture in MongoDB

### 2.1 Category Model (Schema Definition)
```javascript
{
  name: "Smartphones",
  slug: "smartphones",
  description: "Flagship, mid-range and budget smartphones",
  icon: "Smartphone",
  groups: [
    {
      name: "Display",
      fields: [
        { key: "display_size", label: "Screen Size", type: "text", unit: "inches", filterable: true, showOnCard: true },
        { key: "display_type", label: "Panel Type", type: "select", options: ["AMOLED", "OLED", "Super AMOLED", "IPS LCD"], filterable: true },
        { key: "refresh_rate", label: "Refresh Rate", type: "select", options: ["60Hz", "90Hz", "120Hz", "144Hz", "165Hz"], filterable: true },
        { key: "resolution", label: "Resolution", type: "text" },
        { key: "peak_brightness", label: "Peak Brightness", type: "number", unit: "nits" }
      ]
    },
    {
      name: "Performance",
      fields: [
        { key: "chipset", label: "Processor", type: "text", filterable: true, showOnCard: true },
        { key: "ram", label: "RAM", type: "select", options: ["4GB", "6GB", "8GB", "12GB", "16GB", "24GB"], filterable: true, showOnCard: true },
        { key: "storage", label: "Storage", type: "select", options: ["64GB", "128GB", "256GB", "512GB", "1TB"], filterable: true }
      ]
    },
    {
      name: "Camera",
      fields: [
        { key: "rear_camera", label: "Rear Camera Setup", type: "text", showOnCard: true },
        { key: "front_camera", label: "Front Camera", type: "text" },
        { key: "video_recording", label: "Max Video Resolution", type: "text" }
      ]
    },
    {
      name: "Battery & Charging",
      fields: [
        { key: "battery_capacity", label: "Battery Capacity", type: "number", unit: "mAh", filterable: true, showOnCard: true },
        { key: "charging_speed", label: "Charging Speed", type: "number", unit: "W" },
        { key: "wireless_charging", label: "Wireless Charging", type: "boolean" }
      ]
    }
  ]
}
```

### 2.2 Product Model (Dynamic Specs Storage)
```javascript
{
  name: "OnePlus 12 5G",
  slug: "oneplus-12-5g",
  brand: "OnePlus",
  model: "12",
  category: ObjectId("..."),
  tagline: "Smooth Beyond Belief with Snapdragon 8 Gen 3 & Hasselblad Camera",
  description: "...",
  highlights: ["Snapdragon 8 Gen 3", "120Hz 2K ProXDR Display", "5400mAh with 100W SuperVOOC"],
  pros: ["Exceptional battery life and 100W charging", "Vibrant 4500 nit display", "Premium build quality"],
  cons: ["No IP68 (IP65 only)", "Curved screen not for everyone"],
  specs: {
    display_size: "6.82",
    display_type: "AMOLED",
    refresh_rate: "120Hz",
    peak_brightness: 4500,
    chipset: "Snapdragon 8 Gen 3",
    ram: "16GB",
    storage: "512GB",
    rear_camera: "50MP + 64MP + 48MP",
    battery_capacity: 5400,
    charging_speed: 100,
    wireless_charging: true
  },
  pricing: {
    amazon: {
      price: 64999,
      mrp: 69999,
      url: "https://www.amazon.in/dp/B0CQPNR38Q",
      inStock: true,
      lastUpdated: new Date()
    },
    flipkart: {
      price: 63999,
      mrp: 69999,
      url: "https://www.flipkart.com/oneplus-12",
      inStock: true,
      lastUpdated: new Date()
    }
  },
  media: {
    heroVideo: "/media/oneplus-12-hero.mp4",
    poster: "/media/oneplus-12-poster.webp",
    gallery: ["/media/oneplus-12-1.webp", "/media/oneplus-12-2.webp", "/media/oneplus-12-3.webp"]
  },
  featured: true,
  status: "published"
}
```

---

## 3. Product Page Signature Scroll Choreography

### 3.1 Scroll Physics & Easing
- Target transition range: first `0` to `70vh` of scroll.
- Normalized progress $p \in [0, 1]$.
- Easing curve: `cubic-bezier(0.22, 1, 0.36, 1)` applied to translate and scale.
- Desktop behavior:
  - At $p = 0$: Left half takes 50% viewport width, full height minus header. Right half shows title, tagline, Amazon & Flipkart price tiles, and best price badge.
  - At $p \in (0, 1)$: Left video container scales down to a square (`min(40% container, 520px)`), border-radius increases from 0 to 24px, docking into a sticky left column.
  - At $p = 1$: Media enters sticky docked mode as a unified carousel (video + photos); right column displays highlights, dynamic spec accordions, pros/cons, and similar products. A sticky top price bar slides into view.
- Mobile adaptation:
  - Hero video takes 56% height on top; collapses on scroll into a 96px compact sticky media thumbnail with title, lowest price, and "Buy" CTA.
  - Reduced-motion toggle (`prefers-reduced-motion: reduce`) skips scroll animation and renders directly in docked mode.

---

## 4. Affiliate Click Tracking & Compliance

- Outbound link handler: `GET /api/affiliate/redirect/:productId/:store`
- Redirect logic:
  1. Record click document: `{ productId, store, ip, userAgent, referrer, timestamp }`.
  2. Increment product click counters (`clicks.amazon` / `clicks.flipkart`).
  3. Respond with HTTP 302 or client redirect to the affiliate destination URL with `rel="sponsored nofollow noopener"`.
- Compliance statements:
  - Under Buy buttons: *"Probuy may earn a commission when you buy through links on this page. It does not change the price you pay."*
  - Near prices: *"Prices as of [Timestamp]. Prices and availability subject to change."*
  - Footer Amazon Associates required statement.

---

## 5. UI Craft & Design System Tokens

- **Fonts**: Plus Jakarta Sans (Headings, 700/800), Inter (Body, 400/500/600, `tabular-nums` for prices).
- **Colors**:
  - `--bg`: `#FFFFFF` (Light) / `#0B1020` (Dark)
  - `--surface`: `#F3F5FA` (Light) / `#131A2E` (Dark)
  - `--primary`: `#4F46E5` (Indigo-600) / `#818CF8` (Indigo-400)
  - `--accent`: `#0F9F8F` (Teal-600) / `#2DD4BF` (Teal-400)
  - `--store-amazon`: `#FF9900`
  - `--store-flipkart`: `#2874F0`
- **Component Palette**: Built with high aesthetic polish, zero visual slop, glassmorphic accents where appropriate, smooth transitions, responsive mobile bottom sheets for filters/sort, and tactile micro-interactions.
