# REQUIREMENTS.md — Formal Requirements Tracking

> **Milestone**: v1.0
> **Updated**: 2026-10-25

---

## 1. Functional Requirements

| ID | Requirement | Source | Phase | Status |
|----|-------------|--------|-------|--------|
| **REQ-01** | **Backend API Foundation**: Express.js server, MongoDB connection (with in-memory/Atlas support), JWT authentication, and structured error handling. | SPEC Goal 3 | 1 | Complete |
| **REQ-02** | **Category & Spec Schema Engine**: Dynamic Category model supporting spec groups and field definitions (`type`, `label`, `unit`, `options`, `filterable`, `showOnCard`). | PRD 5.3 | 1 | Complete |
| **REQ-03** | **Product Data Model**: Product schema with dynamic specs map, Amazon & Flipkart pricing with "as of" dates, media (video, poster, gallery), highlights, pros/cons, and click counters. | PRD 5.3, 5.8 | 1 | Complete |
| **REQ-04** | **Seed Database**: Rich seed dataset of 12+ real-world products across Smartphones, Laptops, Tablets, and TVs with accurate specs and pricing. | PRD 2 | 1 | Complete |
| **REQ-05** | **Frontend App Shell & Design System**: React + Vite application with Tailwind CSS, Plus Jakarta Sans & Inter typography, dark mode toggle, global navbar with search and mobile sheet, and footer. | Design Doc 2, 3 | 2 | Pending |
| **REQ-06** | **Homepage**: Hero section with 3D product showcase, "Explore Products" / "List Your Product" CTAs, category tiles, featured products carousel, How Probuy Works (Discover, Compare, Buy), and trust banner. | PRD 5.1 | 2 | Pending |
| **REQ-07** | **Products Catalog & Instant Filter Rail**: Search bar with typo-tolerant autocomplete, category selector, brand filter, price range slider, store availability, category-specific dynamic filters, and sorting. | PRD 5.2 | 2 | Pending |
| **REQ-08** | **Product Cards & Wishlist**: Responsive product card with device render, 3 key specs, lowest price comparison chips (Amazon/Flipkart), "Best price" tag, and instant wishlist toggling. | PRD 5.2, Design 4.2 | 2 | Pending |
| **REQ-09** | **Product Detail Hero View (State A)**: 50/50 desktop split hero with looping 3D product video (play/pause/sound controls, poster fallback) and right-side title, Amazon & Flipkart price tiles with "Buy on" CTAs. | PRD 5.2.1 | 3 | Pending |
| **REQ-10** | **Scroll-Linked Video Dock Choreography**: Linear scroll to $p \in [0, 1]$ mapping that smoothly scales video from 50% width to a docked 24px-rounded square sticky media carousel. | PRD 5.2.1, Design 4.3 | 3 | Pending |
| **REQ-11** | **Docked View & Dynamic Spec Accordions (State C)**: Left sticky media gallery with thumbnails and lightbox; right column with highlights, dynamic category spec accordions (first two open), pros & cons, FAQs, and similar products. | PRD 5.2.1, Design 4.3 | 3 | Pending |
| **REQ-12** | **Sticky Price Bar**: Sleek top banner sliding into view when hero price tiles scroll out of view, displaying product name, both store prices, and primary "Buy" button. | PRD 5.2.1, Design 4.3 | 3 | Pending |
| **REQ-13** | **Mobile Product Detail Adaptation**: Top 56% media container collapsing into compact 96px sticky strip with title, lowest price, and CTA; mobile bottom sheet for gallery. | PRD 5.2.1, Design 4.3 | 3 | Pending |
| **REQ-14** | **Outbound Click Engine & Redirect Tracking**: Internal `/api/affiliate/redirect/:id/:store` route logging timestamp, IP, referrer, and userAgent before redirecting with `rel="sponsored nofollow noopener"`. | PRD 5.8 | 1 | Complete |
| **REQ-15** | **User Authentication & Profiles**: JWT-based sign up (with password strength check), log in, remember me, profile page, and saved wishlist management. | PRD 5.4 | 4 | Pending |
| **REQ-16** | **"List Your Product" 4-Step Submission Flow**: Multi-step wizard (Basics -> Category-generated Specs -> Media & Links -> Review) with image previews, rate limiting, and submitter tracking. | PRD 5.5 | 4 | Pending |
| **REQ-17** | **"Contact Us" Customer Ticketing**: Support form with topic dropdown, message character counter, FAQ accordions, and admin inquiry management. | PRD 5.6 | 4 | Pending |
| **REQ-18** | **Admin Dashboard**: Overview metrics (products count, pending submissions, new messages, outbound click metrics by marketplace, top clicked products, stale price warnings). | PRD 5.7 | 5 | Pending |
| **REQ-19** | **Admin Product Management**: Full CRUD, tabbed editor (Basics, Dynamic Specs, Media, Pricing & Links, Content, SEO), preview mode, and publish/unpublish toggle. | PRD 5.7 | 5 | Pending |
| **REQ-20** | **Admin Category & Spec Schema Builder**: Visual UI to add categories, spec groups, and define fields (`key`, `label`, `type`, `unit`, `options`, `filterable`, `showOnCard`) with real-time preview. | PRD 5.7 | 5 | Pending |
| **REQ-21** | **Admin Submissions Moderation Queue**: Review submitted products, status change (Under Review, Needs Changes, Approved, Rejected), and one-click convert to draft product (stripping user affiliate tags). | PRD 5.5, 5.7 | 5 | Pending |
| **REQ-22** | **Admin Message Inbox**: Review customer inquiries with status toggles (New, In Progress, Resolved). | PRD 5.6, 5.7 | 5 | Pending |

---

## 2. Non-Functional Requirements (NFR)

| ID | Requirement | Category | Phase | Status |
|----|-------------|----------|-------|--------|
| **NFR-01** | Mobile-First Responsiveness: Flawless layout on 360px mobile viewports up to 1536px ultrawide displays. | UX | All | Pending |
| **NFR-02** | Performance: LCP $\le$ 2.5s on simulated 4G mobile, hero videos $\le$ 4MB with poster placeholder and pause on off-screen. | Performance | 3, 6 | Pending |
| **NFR-03** | Accessibility: WCAG 2.2 AA compliance, visible focus states, 44x44px minimum touch targets, keyboard navigation, and `prefers-reduced-motion` support. | A11y | All | Pending |
| **NFR-04** | Affiliate Compliance: Clear disclosure statement under Buy buttons, in the footer, and on legal pages (`/affiliate-disclosure`). Explicit "as of" timestamps on all prices. | Legal | All | Pending |
| **NFR-05** | Security: JWT tokens stored safely, hashed passwords with bcrypt, rate limiting on submission and auth endpoints, sanitized user input. | Security | 1, 4 | Pending |

---

## 3. Constraints

| ID | Constraint | Source | Impact |
|----|------------|--------|--------|
| **CON-01** | MERN stack only (MongoDB, Express, React, Node.js). | User Prompt | Core application framework. |
| **CON-02** | No direct scraping of Amazon or Flipkart web pages; rely on manual curation or official APIs. | PRD Section 8 | Pricing workflow and seed generation. |
| **CON-03** | Use Stitch MCP for frontend UI generation and design fidelity with Impeccable & Taste skill standards. | User Prompt & Global Rules | UI design, component craft, and anti-slop guidelines. |

---

*Last updated: 2026-10-25*
