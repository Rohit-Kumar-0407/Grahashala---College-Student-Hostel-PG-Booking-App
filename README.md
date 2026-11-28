# Grahashala

Grahashala is a college-student-focused housing discovery and bed-level booking prototype (MERN + TypeScript).

## Status

Phase 1 foundation in progress. This README will be expanded as phases land.

## Workspace

- `client/` - React + Vite web app
- `server/` - Express API
- `shared/` - Shared Zod schemas, types, and enums

## Quick start

1. Install dependencies: `npm install`
2. Copy env templates if needed (repo includes empty `.env` files by design).
3. Start dev: `npm run dev`
4. Health check: `GET http://localhost:5000/api/v1/health`

## Scripts

- `npm run dev` - run shared/server/client in dev mode
- `npm run lint` - lint all workspaces
- `npm run typecheck` - TypeScript checks
- `npm run test` - tests
- `npm run build` - production builds
- `npm run seed` - seed script (skeleton in Phase 1)

## Environment

`server/.env` and `client/.env` are intentionally present with empty values. Optional integrations are disabled when unconfigured; required server keys fail fast with a clear message.
