# Grahashala

Grahashala is a college-student-focused housing discovery and bed-level booking prototype built with the **MERN** stack.

## Structure

- `frontend/` - React + Vite app
- `backend/` - Express + MongoDB API

## Quick start

1. `npm install`
2. Configure required backend env values in `backend/.env` (`MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`).
3. `npm run dev`

Frontend: `http://localhost:5173`  
Backend: `http://localhost:5000/api/v1/health`

## Notes

- `.env` files are present with empty values by design. Optional integrations degrade/disable when unconfigured.
- Phase 1-3 baseline is being ported to plain JavaScript in this structure.
