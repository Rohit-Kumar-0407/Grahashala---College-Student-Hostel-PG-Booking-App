# SPEC.md — Project Specification

> **Status**: `FINALIZED`
>
> ⚠️ **Planning Lock**: Spec finalized based on Probuy PRD v1.0 and Design Document v1.0.

---

## Vision
Probuy is an electronics discovery and affiliate-marketing web platform tailored for Indian shoppers ("Buy Fast, Buy Smart"). Curated by administrators, it enables visitors to discover electronics (smartphones, laptops, tablets, TVs, and more), understand each product via a cinematic 3D product video and category-specific dynamic specifications, compare real-time/manual prices side-by-side between Amazon India and Flipkart, and seamlessly click through via affiliate links to purchase. Probuy earns commissions without holding inventory, taking payments, or handling fulfillment.

---

## Goals
1. **Signature Visual Product Experience**: Deliver a memorable, persuasive product detail page featuring a full-viewport hero 3D product video that smoothly transitions on scroll into a docked sticky media gallery alongside dynamic category-driven specifications and a sticky price bar.
2. **Instant Search & Intelligent Dynamic Filtering**: Enable shoppers to search with autocomplete/typo-tolerance and filter by category, brand, price range, availability, and schema-generated category-specific attributes (e.g., RAM/chipset for phones, screen size/panel for TVs).
3. **MERN-Powered Dynamic Catalogue & Schema Builder**: Provide an Express/MongoDB backend where categories own spec schemas, enabling admins to create products with tailored attributes, manage pricing modes (manual/auto/hidden with "as of" timestamps), and publish without code changes.
4. **Outbound Affiliate Click Engine & Compliance**: Route all marketplace outbound clicks through an internal logging redirect (`/api/affiliate/redirect/:id`), attaching proper `rel="sponsored nofollow noopener"`, storing click analytics, and maintaining strict affiliate disclosure compliance.
5. **Community Submissions & Customer Engagement**: Support user authentication, saved wishlists, a 4-step "List Your Product" submission pipeline with admin moderation, and a "Contact Us" ticketing system.
6. **Impeccable & Responsive Design**: Deliver mobile-first responsive craft (360px to 1536px), adhering to Probuy design tokens (Plus Jakarta Sans/Inter, Indigo primary `#4F46E5`, Teal accent `#0F9F8F`, dark mode support, and fluid micro-interactions).

---

## Non-Goals (Out of Scope for v1)
- Shopping cart, checkout, or payment gateway processing (Probuy is strictly affiliate discovery).
- Direct inventory warehousing, order fulfillment, or shipping tracking.
- Marketplaces beyond Amazon.in and Flipkart.
- Native mobile applications (iOS/Android) — focus is on a native-feeling mobile web PWA experience.
- User-written reviews or ratings system (v1 focuses on curated expert specs, pros/cons, and highlights).
- Multi-language localization (v1 is English; Hindi and Marathi interfaces deferred to v2.0).
- Web scraping of marketplace prices (strictly use manual updates or official Creator/Affiliate APIs).

---

## Users & Roles
- **Visitor (Guest)**: Browse Home, explore category tiles, search and filter the Products catalogue, experience 3D video product detail pages, view side-by-side Amazon vs. Flipkart prices, click out to buy, use Contact Us, sign up or log in.
- **Registered User**: Everything a visitor can do, plus personal Wishlist, submitting products for review via "List Your Product", viewing submission statuses in "My Submissions", and profile management.
- **Admin**: Full access to the Admin Panel: metrics dashboard (outbound clicks, top products, stale prices), Product CRUD with multi-tab editor, dynamic Category and Spec Schema builder, Submissions moderation queue (Approve/Reject/Convert to draft), Contact Us message inbox, and site settings.

---

## Constraints
- **Stack**: MERN (MongoDB with Mongoose, Express.js backend API, React 18+ with Vite frontend, Node.js).
- **Styling & Design System**: Tailwind CSS + custom CSS variables matching Probuy tokens (`--bg`, `--surface`, `--primary: #4F46E5`, `--accent: #0F9F8F`, `--store-amazon: #FF9900`, `--store-flipkart: #2874F0`), Plus Jakarta Sans (Headings), Inter (Body & tabular prices), Lucide icons.
- **UI Design & Generation**: Stitch MCP integration and craft guidelines (Impeccable, Taste skill, Emil Kowalski motion principles).
- **Compliance & Legal**: Amazon Associates and ASCI/DPDP Act 2023 compliance, clear affiliate disclosures near all buy buttons and footer, "as of" timestamps on all prices, no scrape policy.
- **Performance Budget**: Mobile 4G LCP $\le$ 2.5s, hero videos $\le$ 4MB (with poster image and graceful fallback), respect `prefers-reduced-motion`.

---

## Success Criteria
- [ ] Fully functional MERN architecture with clear modular directory structure (`server/` and `client/`).
- [ ] Database models implemented for Products, Categories (with JSON spec schemas), Users, Submissions, Messages, and Click Logs.
- [ ] Home page with hero 3D preview, How It Works, Category tiles, Featured products, Trust strip, and Footer.
- [ ] Products catalog with search autocomplete, multi-facet category-driven filter rail, sorting, URL state sync, and responsive bottom sheets on mobile.
- [ ] Product Detail Page with opening 50/50 split hero, smooth scroll-linked video dock to sticky gallery, dynamic category spec accordions, side-by-side Amazon/Flipkart price tiles with Best Price badge, and sticky price bar.
- [ ] Authentication system (JWT-based sign up, login, profile, protected routes, and role-based access).
- [ ] "List Your Product" 4-step wizard with category-specific spec input, file upload previews, and submission tracking.
- [ ] Contact Us page with topic selection, message counter, FAQ accordion, and inquiry routing.
- [ ] Complete Admin Panel: Dashboard analytics, Product editor tabs, Category schema builder, Submissions moderation, and Message inbox.
- [ ] Internal click logging redirect service tracking timestamp, marketplace, and product.
- [ ] Seed data populated with realistic Indian electronics across 4+ categories (Smartphones, Laptops, Tablets, TVs) with Amazon and Flipkart pricing.

---

*Last updated: 2026-10-25*
