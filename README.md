# Grahashala

Grahashala is a college-student-focused housing discovery and bed-level booking prototype (MERN).

## Workspace

- `frontend/` — React + Vite + Tailwind
- `backend/` — Express + Mongoose + Zod

## Setup

1. Install deps: `npm install`
2. Configure `backend/.env` (required keys fail fast):
   - `MONGODB_URI`
   - `JWT_ACCESS_SECRET`
   - `JWT_REFRESH_SECRET`
   - `CLIENT_URL` required in production
3. Configure `frontend/.env`:
   - `VITE_API_URL=http://localhost:5000/api/v1`
4. Run dev: `npm run dev`

Frontend: `http://localhost:5173`  
Backend health: `http://localhost:5000/api/v1/health`

## Scripts

- `npm run dev` — run frontend + backend
- `npm run lint` — lint workspaces
- `npm run test` — backend tests (vitest)
- `npm run build` — frontend build
- `npm run seed -w backend` — demo seed (disabled in production; requires DB)

## Implemented baseline

- **Auth/RBAC**: register/login/refresh/logout, email verify/reset (console when SMTP unconfigured), role guards, rate limits, audit log.
- **Users/colleges/uploads/properties**: student verification endpoints, college CRUD/search, signed Cloudinary upload contract (503 when unconfigured), owner property draft/submit/admin review, nearby college recompute.
- **Discovery**: public property search/detail, basic filters/sort, college-first query params.
- **Rooms/beds**: owner room/bulk create, apply-type pricing, bed block/unblock, property price/bed stats recompute.
- **Bookings/payments**: bed hold booking, manual UPI QR payment link, UTR submit with duplicate check, owner confirm/reject, cancel/expiry handling, idempotency key support, transaction fallback when replica set unavailable.
- **Notifications/realtime**: in-app notifications + email fallback/log, Socket.IO auth handshake, `notification:new`, `booking:updated`, `bed:updated`, frontend query invalidation + 15s polling fallback.
- **Jobs/admin**: booking expiry interval, reminder/attention interval, admin payment-attention endpoint/UI.

## Environment / integrations

`.env` files are intentionally present with empty values. Missing required backend keys fail fast. Optional integrations degrade clearly:

- **SMTP**: unconfigured => emails logged by logger, no send.
- **Cloudinary**: unconfigured => upload/sign endpoints return `503 FEATURE_DISABLED`.
- **Maps**: unconfigured => map features should use manual lat/lng/degraded UI (not fully implemented).
- **Mongo transactions**: booking service uses transactions on replica sets; falls back on standalone Mongo.

## Testing notes

- Auth and booking integration tests are gated by `MONGODB_URI_TEST` or `ALLOW_MONGO_MEMORY_SERVER=true`.
- No live DB/API smoke tests are included in default CI/local run here; run with configured env for end-to-end verification.

## Security / ops notes

- Access token in memory; refresh token in httpOnly cookie.
- Do not commit secrets. `.env` values should remain empty in repo.
- Rate limiting enabled on API; auth/booking flows should be reviewed before production.
