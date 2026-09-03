# Onam 2026 — Registration, Manual Payment Approval & Digital Entry Pass System

A production-oriented registration platform for a college Onam festival:
students register, pay externally (no payment gateway), an authorized admin
manually verifies the payment, and the system automatically issues a digital
entry pass with a secure QR code that can only be checked in once.

This is a real, working full-stack application — not a prototype. Every
button performs a real backend operation.

## What's in here

```
onam-registration/
├── backend/     Node.js + Express + TypeScript API
├── frontend/    React + Vite + TypeScript + Tailwind site (public + admin portals)
├── README.md
├── SETUP.md              step-by-step local setup
├── DEPLOYMENT.md         deploying frontend + backend without a payment gateway
├── API_DOCUMENTATION.md  every endpoint, request/response shape
└── SECURITY.md           the security model and what was tested
```

## Quick start (local development)

```bash
# Backend
cd backend
npm install
cp .env.example .env       # STORAGE_DRIVER=local works out of the box, no Google setup needed
npm run seed                # creates a dev event, SUPER_ADMIN, ADMIN, scanner, demo content
npm run dev                  # http://localhost:4000

# Frontend (separate terminal)
cd frontend
npm install
cp .env.example .env
npm run dev                  # http://localhost:5173
```

Dev login (created by `npm run seed`, **development only**):

- Super Admin: `superadmin@onam.dev` / `ChangeMe123!`
- Admin: `admin@onam.dev` / `ChangeMe123!`

See [SETUP.md](./SETUP.md) for the full walkthrough, including switching to a
real Google Sheet for production.

## Core design decisions

- **No payment gateway.** Students pay externally via UPI; the platform only
  records what they claim to have paid and an admin manually verifies it
  against the real bank/UPI account before a ticket is issued.
- **Two-role system.** `SUPER_ADMIN` has full system control (pricing,
  website content, admin/scanner management). `ADMIN` is operational only
  (approve payments, scan QR codes, check in attendees). Enforced entirely
  server-side — see [SECURITY.md](./SECURITY.md).
- **Google Sheets as the database**, accessed only by the backend, never the
  browser. A storage abstraction (`TableStore`) makes this swappable — the
  same business logic runs against a local JSON store in development and a
  real Google Sheet in production.
- **No client-trusted state.** Price, capacity, payment status, approval,
  and check-in are all backend-authoritative. Tested explicitly — see
  `backend/src/tests/authorization.test.ts`.
- **Concurrency without a real database.** Google Sheets has no
  transactions, so payment approval and QR check-in are wrapped in an
  in-process keyed mutex (`backend/src/locks/mutex.ts`) that makes both
  operations atomic and idempotent. This is tested directly by firing
  simultaneous requests at the same payment/ticket — see
  `backend/src/tests/checkin.test.ts` and `payment.test.ts`.
