# Grahashala Release Note (Prototype Baseline)

## Summary

Grahashala is a plain MERN prototype for college-student housing discovery and bed-level booking. This baseline implements core Phase 1-7 flows with initial Phase 8 hardening (seed, docs, basic PWA shell).

## Included

- **Workspace**: `frontend/` (React + Vite + Tailwind) + `backend/` (Express + Mongoose + Zod).
- **Auth/RBAC**: register/login/refresh/logout, rotating refresh tokens in httpOnly cookies, access token in memory, email verification/reset (console fallback when SMTP unconfigured), role guards, rate limits, audit logging.
- **Users/Colleges/Uploads**: student profile/verification endpoints, college CRUD/search/CSV import support, signed upload contract (`503 FEATURE_DISABLED` when Cloudinary unconfigured).
- **Properties/Rooms/Beds**: owner draft/submit/review flow, room/bulk creation, bed block/unblock, price/bed stats recompute, nearby colleges recompute.
- **Discovery**: public property search/detail with basic filters/sort and college-first query params.
- **Bookings/Payments**: bed hold booking, manual UPI QR link, UTR submission with duplicate check, owner confirm/reject, cancel/expiry handling, idempotency key support, Mongo transaction fallback when replica set unavailable.
- **Notifications/Realtime**: in-app notifications + email fallback/log, Socket.IO auth handshake, `notification:new` / `booking:updated` / `bed:updated`, frontend query invalidation + polling fallback.
- **Jobs/Admin**: booking expiry/reminder intervals, basic admin payment-attention endpoint/UI.
- **Phase 8 baseline**: demo seed script, expanded README, manifest + basic service worker.

## Verification (this environment)

- `npm run lint` — pass
- `npm run test -w backend` — pass (4 passed, 3 skipped)
- `npm run build` — pass (frontend chunk-size warning)

Integration tests for auth/bookings are gated by `MONGODB_URI_TEST` or `ALLOW_MONGO_MEMORY_SERVER=true` and were skipped here.

## Known Gaps / Risks

- No live DB/API/E2E smoke tests run in this environment; `.env` templates are empty by design.
- Booking concurrency/idempotency needs stress testing on real Mongo replica set.
- Manual UPI flow is baseline only: signed QR/screenshot delivery UX, dispute tooling, and richer payment state handling are incomplete.
- Realtime is basic (cache invalidation + polling fallback); no offline sync/PWA background behavior.
- Maps/navigation, full accessibility pass, Lighthouse 80+, and production security review are not complete.
- Admin console is minimal; moderation/dispute workflows need expansion.

## Operator Checklist

- Configure required backend env: `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and `CLIENT_URL` in production.
- Use Mongo replica set for transaction guarantees; validate fallback behavior if standalone.
- Configure optional integrations (SMTP/Cloudinary/Maps) and verify disabled/degraded paths.
- Run gated integration tests against a test DB; add booking concurrency/E2E coverage.
- Review CORS/cookies/rate limits/upload access controls/audit coverage before production.
- Do not commit secrets; keep `.env` values empty in git.