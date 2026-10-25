# DECISIONS.md — Architecture Decision Records

> **Purpose**: Log significant technical decisions and their rationale.

---

## Decisions

### [DECISION-001] MERN Stack Selection
**Date**: 2026-10-25
**Status**: Accepted

**Context**:
The client requested an affiliate marketing discovery ecommerce platform called "Probuy" using the MERN stack with responsive design, dynamic specs, and visual 3D product heroes.

**Decision**:
Use Node.js + Express for the REST API backend, MongoDB (Mongoose) for dynamic schemaless document storage, and React (Vite) + Tailwind CSS for the frontend client.

**Rationale**:
MongoDB naturally accommodates dynamic, category-specific product specifications without requiring cumbersome relational table alterations. Express provides a lightweight, performant API foundation. React with Vite offers lightning-fast HMR and fluid component rendering.

**Consequences**:
Need clear data validation and schema generation logic on top of MongoDB to ensure category-spec consistency.

---

### [DECISION-002] Category-Driven Spec Schema Architecture
**Date**: 2026-10-25
**Status**: Accepted

**Context**:
Different electronics categories (Smartphones, Laptops, Tablets, TVs) require completely distinct specifications (e.g. refresh rate and chipset for phones; HDMI ports and panel type for TVs). Admins need to add categories or fields without modifying backend or frontend code.

**Decision**:
Store category spec definitions as an array of `groups`, each containing `fields` (`key`, `label`, `type`, `unit`, `options`, `required`, `filterable`, `showOnCard`). The product model stores a flexible `specs: Map` or key-value object. Both admin input forms and public product spec accordions are dynamically rendered from the category's schema.

**Rationale**:
Eliminates code deployments for category modifications while keeping filtering and comparison fully dynamic and structured.

---

### [DECISION-003] Scroll-Linked Video Docking Choreography
**Date**: 2026-10-25
**Status**: Accepted

**Context**:
PRD and Design Document mandate a signature product page experience: 50% split hero at scroll 0, smoothly transitioning into a docked 24px-rounded square sticky media carousel on the left while the right column displays descriptive content.

**Decision**:
Implement a scroll progress calculator mapping the first 70vh of scroll into $p \in [0, 1]$, applying `cubic-bezier(0.22, 1, 0.36, 1)` easing to CSS transforms and border-radius. Provide graceful fallback for `prefers-reduced-motion` and mobile viewports.

---

### [DECISION-004] Internal Affiliate Redirect Engine
**Date**: 2026-10-25
**Status**: Accepted

**Context**:
Probuy earns revenue through qualifying affiliate links on Amazon.in and Flipkart. Clicks must be logged for analytics, and external links must strictly comply with affiliate program rules and Indian regulatory standards.

**Decision**:
All "Buy on Amazon" and "Buy on Flipkart" buttons link to internal endpoint `/api/affiliate/redirect/:productId/:store`. The backend logs the click event (product, store, timestamp, IP, user-agent) and immediately redirects (HTTP 302) to the affiliate URL. Public links include `rel="sponsored nofollow noopener"`.

---

*Last updated: 2026-10-25*
