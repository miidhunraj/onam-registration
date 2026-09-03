# Deployment Guide

The system is split into two independently deployable pieces. Neither
requires the developer's laptop to stay online once deployed.

```
Internet
   |
Frontend hosting (static)
   |
Backend hosting (Node process)
   |
Google Sheets API
   |
Google Spreadsheet
```

## Backend

The backend is a standard Node.js/Express server (`npm run build && npm start`).
It works on any Node hosting platform (Render, Railway, Fly.io, a plain VPS,
etc.). Free-tier availability changes over time - check current pricing and
limits on whichever platform you pick before committing to it.

Required environment variables (see `.env.example`):

```
NODE_ENV=production
PORT=<platform-assigned or your choice>
FRONTEND_URL=<your deployed frontend URL, exact, no trailing slash>
SESSION_SECRET=<a long random string, e.g. openssl rand -hex 32>
STORAGE_DRIVER=google
GOOGLE_SHEET_ID=<your spreadsheet ID>
GOOGLE_CLIENT_EMAIL=<service account email>
GOOGLE_PRIVATE_KEY=<service account private key, with \n sequences intact>
```

Important operational notes:

- This backend keeps sessions and concurrency locks in the Node process's
  memory (see `backend/src/locks/mutex.ts` and `backend/src/auth/authService.ts`).
  This is safe and correct as long as you run exactly one backend
  instance. Do not horizontally scale this backend behind a load balancer
  without first moving sessions and locks to a shared store (e.g. Redis) -
  otherwise two instances could both approve the same payment or check in
  the same ticket simultaneously, defeating the concurrency protections.
  A single small instance comfortably handles an event of ~600 attendees.
- Build with `npm run build`, run with `npm start` (runs `dist/server.js`).
- Health check endpoint: `GET /api/health`.

## Frontend

The frontend is a static Vite build (`npm run build` produces `dist/`).
Deploy `dist/` to any static host (Netlify, Vercel, Cloudflare Pages,
GitHub Pages, etc.).

Required environment variable at build time:

```
VITE_API_URL=https://your-backend-url.example.com/api
```

Because Vite inlines env vars at build time, you must rebuild the frontend
if the backend URL changes.

## HTTPS

Both the payment/QR flows and the scanner's camera access require HTTPS in
production (browsers block camera access on plain HTTP for non-localhost
origins). Most static hosts and Node platforms provide HTTPS automatically
- verify it's active before your event.

## CORS and cookies

The backend only accepts requests from the exact FRONTEND_URL you
configure, and session cookies are set with SameSite=Lax and Secure in
production. If you serve the frontend from a different subdomain than
expected, update FRONTEND_URL and redeploy the backend.

## Google Sheets permissions

Double-check, before your event:

- The spreadsheet is shared with the service account's email as Editor
  (not just Viewer).
- The Google Sheets API is enabled on the same Google Cloud project as the
  service account.
- GOOGLE_SHEET_ID matches the spreadsheet you actually shared.

## Backup

Because Google Sheets is your database, back it up periodically during the
registration period and especially right before and after your event:

- File > Make a copy in Google Sheets creates a full point-in-time
  backup you can restore from if needed.
- Additionally, the Super Admin portal's Reports page lets you export
  registrations, payments, tickets, and check-ins as CSV at any time -
  useful for offline backups or handing data to organizers who don't have
  spreadsheet access.

## Production checklist

Before your event, verify:

- [ ] Event information (name, date, venue, description) is correct
- [ ] Ticket price is correct
- [ ] Payment instructions, UPI ID, and payment QR are correct
- [ ] Maximum capacity is correct
- [ ] Every admin account is a real staff member with a real password
      (reset the temporary passwords)
- [ ] Every scanner account is created and assigned to the right gate
- [ ] HTTPS is active on both frontend and backend
- [ ] FRONTEND_URL on the backend matches the deployed frontend exactly
- [ ] Google Sheets permissions verified (service account has Editor access)
- [ ] A spreadsheet backup has been taken
- [ ] Full registration -> payment -> approval -> ticket -> scan flow has
      been tested against the production URLs (not just localhost)
- [ ] Duplicate registration is rejected
- [ ] A fake/random QR code returns "invalid entry pass"
- [ ] A cancelled ticket fails scanning
- [ ] Scanning the same valid ticket twice returns "already checked in"
      the second time
- [ ] Camera scanning tested on the actual phones staff will use at the gate
- [ ] Mobile browsers tested for registration, payment, and ticket viewing
