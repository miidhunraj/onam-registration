# Setup Guide

This guide assumes no prior backend experience. Follow it top to bottom.

## 1. Install Node.js

You need Node.js 20 or later. Check what you have:

```bash
node --version
```

If you don't have it, download it from https://nodejs.org (the "LTS" version).

## 2. Get the code onto your machine

If you received this as a folder, just open a terminal inside
`onam-registration/`. It contains two independent projects: `backend/` and
`frontend/`.

## 3. Backend setup (fastest path, no Google Cloud needed yet)

```bash
cd backend
npm install
cp .env.example .env
```

Open `.env` and leave `STORAGE_DRIVER=local` - this stores data in JSON
files under `backend/src/data/` instead of a real Google Sheet, so you can
run the whole system locally with zero external setup.

Create the initial event, admin accounts, and demo content:

```bash
npm run seed
```

This prints two dev accounts to your terminal - development only, never
use these in production:

```
superadmin@onam.dev / ChangeMe123!
admin@onam.dev / ChangeMe123!
```

Start the backend:

```bash
npm run dev
```

You should see `Onam backend listening on port 4000 (storage: local)`.
Leave this running.

## 4. Frontend setup

Open a new terminal window (keep the backend running):

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open http://localhost:5173 in your browser. You should see the Onam 2026
homepage with live data from your backend.

## 5. Try the full flow locally

1. Go to `/register` and register yourself as a student.
2. You'll land on the payment page. Enter any reference number (e.g.
   `TEST123`) and any amount, and submit.
3. Go to http://localhost:5173/staff/login and sign in as
   `admin@onam.dev`.
4. Open Payments, find your submission, click "Approve payment".
5. Go back to your student status link (printed after registration, or
   visit `/registration-status` and paste your token) - it now shows
   "Ticket ready".
6. Open the ticket - you'll see a QR code.
7. Open Scanner in the admin portal (works best on a phone, but your
   laptop camera works too), allow camera access, and scan the QR on your
   ticket (e.g. on a second screen). It should say "Entry approved". Scan it
   again - it should say "Already checked in".

## 6. Setting up a real Google Sheet (required for production)

The local JSON storage is for development only - it lives in a file on
whatever machine runs the backend and isn't a real shared database.

### 6.1 Create a Google Cloud project

1. Go to https://console.cloud.google.com/
2. Create a new project (any name, e.g. "onam-2026").

### 6.2 Enable the Google Sheets API

1. In your project, go to APIs & Services -> Library.
2. Search for "Google Sheets API" and click Enable.

### 6.3 Create a service account

1. Go to APIs & Services -> Credentials.
2. Click Create Credentials -> Service account.
3. Give it any name (e.g. "onam-backend"). Skip optional role assignment.
4. Once created, open the service account, go to the Keys tab, click
   Add key -> Create new key -> JSON. A file downloads - keep it safe,
   never commit it to git.

### 6.4 Create the spreadsheet

1. Create a new Google Sheet at https://sheets.google.com
2. Create the following tabs (sheet names must match exactly), each with a
   header row matching the field names below:

   - EVENTS: eventId, name, description, tagline, venue, eventDate,
     startTime, endTime, ticketPricePaise, currency, maxTickets,
     registrationOpen, status, collegeName, logoUrl, contactEmail,
     contactPhone, ticketPrefix, createdAt, updatedAt
   - ATTENDEES: attendeeId, fullName, collegeId, department, year, phone,
     email, createdAt, updatedAt
   - REGISTRATIONS: registrationId, registrationNumber, eventId,
     attendeeId, status, secureStatusTokenHash, createdAt, updatedAt
   - PAYMENTS: paymentId, registrationId, eventId, amountExpectedPaise,
     amountPaidPaise, paymentReference, paymentDate, proofReference, status,
     submittedAt, verifiedAt, verifiedBy, rejectionReason, createdAt,
     updatedAt
   - TICKETS: ticketId, ticketNumber, registrationId, attendeeId,
     eventId, amountPaidPaise, status, qrCredential, qrCredentialHash,
     issuedAt, checkedInAt, checkedInGate, createdAt, updatedAt
   - ADMINS: adminId, name, email, passwordHash, role, active, createdAt,
     updatedAt
   - SCANNERS: scannerId, name, gateName, deviceIdentifier, active,
     assignedAdminId, lastSeenAt, createdAt, updatedAt
   - CHECKINS: checkInId, ticketId, scannerId, adminId, gateName, result,
     scannedAt
   - AUDIT_LOGS: auditId, adminId, role, action, entityType, entityId,
     previousValue, newValue, metadata, createdAt
   - SCHEDULE: scheduleId, eventId, time, title, description, sortOrder
   - RULES: ruleId, eventId, title, content, sortOrder
   - FAQ: faqId, eventId, question, answer, sortOrder
   - HIGHLIGHTS: highlightId, eventId, title, description, sortOrder
   - SETTINGS: key, value, updatedBy, updatedAt

   Tip: this is tedious by hand. You can also just run the backend once
   against STORAGE_DRIVER=local, run `npm run seed`, and copy the header
   row from each generated JSON file in `backend/src/data/*.json` - the
   keys of the first object are your headers, in order.

3. Click Share on the spreadsheet and share it with the service
   account's email address (looks like
   `onam-backend@your-project.iam.gserviceaccount.com`, found in the
   downloaded JSON key file), with Editor access.
4. Copy the spreadsheet ID from its URL:
   `https://docs.google.com/spreadsheets/d/THIS_PART/edit`

### 6.5 Configure environment variables

In `backend/.env` (production environment, not your local `.env`):

```
STORAGE_DRIVER=google
GOOGLE_SHEET_ID=<the spreadsheet ID from above>
GOOGLE_CLIENT_EMAIL=<the "client_email" field from the downloaded JSON key>
GOOGLE_PRIVATE_KEY="<the "private_key" field, keep the \n characters literally>"
```

### 6.6 Verify

Start the backend with STORAGE_DRIVER=google and hit `GET /api/health` -
if it responds, the server started. Then run `npm run seed` once against
this environment to populate the initial event and admin accounts directly
into the real spreadsheet.

## 7. Creating real admin/scanner accounts

Once you have a real SUPER_ADMIN account (from seeding), log in at
`/staff/login`, go to Admins, and create real accounts for your event
staff - each gets a random temporary password shown once on screen. Do the
same for scanners under Scanners, one per gate/device.

## 8. Testing payment approval and the QR scanner

Follow the same flow as step 5 above, but with real staff accounts.

## Troubleshooting

- "No event configured" errors - you haven't run `npm run seed` yet, or
  the wrong STORAGE_DRIVER is pointed at an empty sheet/data directory.
- CORS errors in the browser console - make sure FRONTEND_URL in the
  backend `.env` exactly matches the URL you're loading the frontend from
  (including port).
- Camera doesn't start on the scanner page - camera access requires
  HTTPS in production (localhost is exempt). Make sure your deployed
  frontend is served over HTTPS.
