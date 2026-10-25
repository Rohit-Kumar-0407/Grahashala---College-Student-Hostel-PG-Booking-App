---
milestone: v1.0
version: 1.0.0
updated: 2026-10-25T21:55:00+05:30
---

# Roadmap

> **Current Phase:** 1 - MERN Backend Foundation & Dynamic Schema Engine
> **Status:** planning
> **Milestone:** v1.0 — MVP Launch

---

## Must-Haves (from SPEC & PRD)

- [ ] Working MERN backend with Express, MongoDB, and REST API endpoints for all core resources.
- [ ] Category-driven spec schema engine supporting dynamic attributes per product category.
- [ ] High-polish React + Vite frontend with Tailwind CSS, Plus Jakarta Sans/Inter typography, and dark mode support.
- [ ] Catalog search with typo tolerance and dynamic category-specific filter rails.
- [ ] Signature product detail experience with 50/50 hero 3D video, scroll-linked dock to sticky gallery, side-by-side Amazon & Flipkart price comparison, and sticky price bar.
- [ ] Outbound affiliate link tracking and redirect endpoint with ASCI/Amazon compliance.
- [ ] User authentication, wishlist, and 4-step "List Your Product" submission workflow.
- [ ] Comprehensive Admin Panel with dashboard analytics, tabbed product editor, schema builder, and submission moderation.

---

## Phases

### Phase 1: MERN Backend Foundation, Dynamic Schema Engine & Seed Database
**Status:** ⬜ Not Started
**Objective:** Build the complete Express REST API, MongoDB data models, dynamic spec schema generator, seed data with realistic Indian electronic products, and affiliate click tracking redirect engine.
**Requirements:** REQ-01, REQ-02, REQ-03, REQ-04, REQ-14

**Plans:**
- [ ] Plan 1.1: Express Server Setup, Database Connectivity & Data Models (Category, Product, User, Submission, Message, ClickLog).
- [ ] Plan 1.2: Dynamic Schema Engine, Seed Scripts (Smartphones, Laptops, Tablets, TVs) & Affiliate Redirect API with Click Logging.

---

### Phase 2: Frontend App Shell, Design System, Homepage & Products Catalog
**Status:** ⬜ Not Started
**Objective:** Initialize React + Vite frontend with Tailwind CSS matching Probuy design tokens, incorporate Stitch MCP UI blueprints, craft the responsive global navigation and footer, build the landing page (Hero, Category Tiles, How It Works, Trust Strip), and develop the Products catalog with instant search and dynamic filter rails.
**Depends on:** Phase 1
**Requirements:** REQ-05, REQ-06, REQ-07, REQ-08

**Plans:**
- [ ] Plan 2.1: Frontend Setup, Design Tokens, Stitch MCP Screen Blueprints, Navbar, Footer, and Theme Context.
- [ ] Plan 2.2: Homepage Implementation (Hero 3D, Categories, Featured Products, Trust Strip).
- [ ] Plan 2.3: Products Catalog Page with Autocomplete Search, Dynamic Schema Filters, and Wishlist Integration.

---

### Phase 3: Signature Product Detail Page & Scroll Choreography
**Status:** ⬜ Not Started
**Objective:** Deliver the signature product detail page: 50/50 opening hero with 3D looping video and side-by-side Amazon vs. Flipkart price tiles, smooth scroll-linked video dock to 24px-rounded square sticky media carousel, dynamic category spec accordions, pros/cons, FAQs, similar products, and sticky top price bar.
**Depends on:** Phase 2
**Requirements:** REQ-09, REQ-10, REQ-11, REQ-12, REQ-13

**Plans:**
- [ ] Plan 3.1: Product Hero (State A) with 3D Video Player, Fallback 3D Canvas, and Amazon/Flipkart Price Tiles with Best Price computation.
- [ ] Plan 3.2: Scroll-Linked Physics & Docking Animation Engine (State C) with sticky media gallery, dynamic spec accordions, and Sticky Price Bar.
- [ ] Plan 3.3: Mobile Sticky Mini-Player, Gallery Bottom Sheet, and Reduced-Motion Adaptation.

---

### Phase 4: Authentication, User Profiles, "List Your Product" & Contact Us
**Status:** ⬜ Not Started
**Objective:** Build the user authentication experience (Sign Up, Log In with split-screen visual, profile management), interactive Wishlist page, the 4-step "List Your Product" wizard with category-specific spec entry and image previews, and the Contact Us page with FAQ accordions.
**Depends on:** Phase 3
**Requirements:** REQ-15, REQ-16, REQ-17

**Plans:**
- [ ] Plan 4.1: Auth System (JWT, Sign Up with password strength, Log In, User Profile, Wishlist state).
- [ ] Plan 4.2: 4-Step "List Your Product" Submission Wizard & "My Submissions" tracker.
- [ ] Plan 4.3: "Contact Us" Page with topic selector, message counter, and FAQ accordions.

---

### Phase 5: Admin Panel, Moderation Queue & End-to-End Validation
**Status:** ⬜ Not Started
**Objective:** Build the complete Admin Panel (Dashboard with click analytics and stale price alerts, Multi-tab Product Editor, Visual Category Schema Builder, Submission Moderation Queue, Message Inbox), legal pages (Terms, Privacy, Affiliate Disclosure), and perform end-to-end testing across desktop and mobile.
**Depends on:** Phase 4
**Requirements:** REQ-18, REQ-19, REQ-20, REQ-21, REQ-22, NFR-01, NFR-02, NFR-03, NFR-04, NFR-05

**Plans:**
- [ ] Plan 5.1: Admin Shell, Dashboard Analytics, and Product Editor (Basics, Dynamic Specs, Media, Pricing, SEO).
- [ ] Plan 5.2: Admin Category Schema Builder, Submissions Moderation Queue, and Message Inbox.
- [ ] Plan 5.3: Legal Pages, Affiliate Compliance Verification, Mobile Responsiveness Audit, and End-to-End Testing.

---

## Progress Summary

| Phase | Status | Plans | Complete |
|-------|--------|-------|----------|
| 1 | ⬜ | 0/2 | — |
| 2 | ⬜ | 0/3 | — |
| 3 | ⬜ | 0/3 | — |
| 4 | ⬜ | 0/3 | — |
| 5 | ⬜ | 0/3 | — |

---

## Timeline

| Phase | Started | Completed | Duration |
|-------|---------|-----------|----------|
| 1 | — | — | — |
| 2 | — | — | — |
| 3 | — | — | — |
| 4 | — | — | — |
| 5 | — | — | — |
