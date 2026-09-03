# API Documentation

Base URL: `http://localhost:4000/api` (development) or your deployed
backend URL + `/api`.

All privileged endpoints require a session cookie (set automatically on
login) and enforce role authorization server-side, regardless of what the
frontend shows or hides.

Error responses follow this shape:

```json
{ "error": "Human-readable message." }
```

Validation errors additionally include `details`, an array of
`{ path, message }`.

---

## Public API (no auth required)

### GET /health
Basic service health check.

### GET /events/current
Returns the current event, registration status, and remaining capacity.
```json
{
  "event": { "eventId": "...", "name": "ONAM 2026", "ticketPricePaise": 25000 },
  "registrationStatus": "OPEN",
  "remainingCapacity": 437
}
```

### GET /events/current/content
Returns CMS-managed content: settings (payment/website key-value pairs),
schedule, rules, FAQ, highlights.

### POST /registrations
Body: `{ fullName, collegeId, department, year, phone, email }`
Returns: `{ registrationNumber, statusToken }`. statusToken is shown to
the student once - it's the secret needed to view `/status/:secureToken`.
Rejects with 409 if registration is closed, tickets are sold out, or this
collegeId already has an active registration for this event.

### POST /payments/submit
multipart/form-data: registrationNumber, paymentReference,
amountPaid, paymentDate, optional proof (image file).
Returns: `{ status: "UNDER_REVIEW", message }`. Never auto-verifies.

### GET /status/:secureToken
Returns the student's registration/payment/ticket progress. 404 if the
token is invalid.

### GET /tickets/:id
Returns the public-safe ticket view including a rendered QR data URL.
Never includes the raw QR credential, admin info, or payment proof.

---

## Auth API

### POST /auth/login
Body: `{ email, password }`. Sets an HTTP-only session cookie on success.

### POST /auth/logout
Clears the session.

### GET /auth/me
Returns the currently authenticated admin, or 401.

---

## Admin API (ADMIN or SUPER_ADMIN)

All routes under /admin/* require an authenticated session with role
ADMIN or SUPER_ADMIN.

| Method | Path | Description |
|---|---|---|
| GET | /admin/dashboard | Live counts + gross verified collection |
| GET | /admin/registrations | All registrations with attendee details |
| GET | /admin/payments | All payments with attendee/registration context |
| GET | /admin/payments/:id/proof | Streams the uploaded proof image (admin-only) |
| POST | /admin/payments/:id/approve | Idempotent. Verifies payment, issues ticket + QR |
| POST | /admin/payments/:id/reject | Body: { reason } (required) |
| GET | /admin/tickets | All tickets (QR credential never included) |
| POST | /admin/tickets/:id/cancel | Cancels a ticket; fails future scans |
| GET | /admin/checkins | All scan events, most recent first |
| GET | /admin/scanners/assigned | Scanners usable by the current admin |
| GET | /admin/scanner/status | { server: "ONLINE" } heartbeat |
| POST | /admin/scanner/retry | Re-checks connectivity |
| POST | /admin/scanner/validate | Body: { credential, scannerId, gateName }. Atomic validate + check-in |
| POST | /admin/scanner/check-in | Alias of /scanner/validate |
| GET | /admin/reports/registrations.csv | CSV export |
| GET | /admin/reports/payments.csv | CSV export |
| GET | /admin/reports/tickets.csv | CSV export |
| GET | /admin/reports/checkins.csv | CSV export |

### POST /admin/payments/:id/approve response
```json
{
  "payment": { "status": "VERIFIED" },
  "ticket": { "ticketNumber": "ONAM26-K7X9Q2", "status": "ISSUED" },
  "alreadyProcessed": false
}
```
Calling this twice for the same payment (e.g. a retried request after a
timeout) returns the same ticket with `alreadyProcessed: true` instead
of creating a second one.

### POST /admin/scanner/validate response
```json
{
  "result": "VALID",
  "ticket": { "ticketNumber": "...", "status": "CHECKED_IN" },
  "attendeeName": "...",
  "previousCheckIn": { "at": "...", "gate": "..." }
}
```
`result` is one of: VALID, ALREADY_USED, INVALID, CANCELLED, EXPIRED,
WRONG_EVENT, REFUNDED, PAYMENT_NOT_APPROVED, NOT_FOUND, NETWORK_ERROR.

---

## Super Admin API (SUPER_ADMIN only)

All routes under /super-admin/* require role SUPER_ADMIN. An ADMIN
session hitting any of these receives 403.

| Method | Path | Description |
|---|---|---|
| GET | /super-admin/dashboard | Full event + stats |
| GET/PATCH | /super-admin/event | Event details |
| PATCH | /super-admin/event/price | Body: { ticketPricePaise }. Only affects new registrations |
| PATCH | /super-admin/event/max-tickets | Body: { maxTickets } |
| PATCH | /super-admin/event/registration-open | Body: { open } |
| GET/PATCH | /super-admin/settings | Generic key/value settings store |
| GET/PATCH | /super-admin/payment-settings | UPI ID, QR image, instructions, deadline, notes |
| GET/PATCH | /super-admin/website | Hero/about/footer/announcements |
| GET/POST | /super-admin/schedule | Also PATCH/DELETE /:id, POST /reorder |
| GET/POST | /super-admin/rules | Same pattern |
| GET/POST | /super-admin/faq | Same pattern |
| GET/POST | /super-admin/highlights | Same pattern |
| GET/POST | /super-admin/admins | List / create admin accounts |
| PATCH | /super-admin/admins/:id | Update profile or { active: boolean } |
| POST | /super-admin/admins/:id/reset-password | Returns a new temporary password |
| GET/POST | /super-admin/scanners | List / create scanners |
| PATCH | /super-admin/scanners/:id | Update, enable/disable, reassign |
| GET | /super-admin/audit-logs | Most recent 200 privileged actions |
| POST | /super-admin/emergency-actions | Body: { ticketId, gateName, reason, confirm: true }. Manual check-in override, heavily audited |

### PATCH /super-admin/event/price response
```json
{ "event": { "ticketPricePaise": 30000 } }
```
Existing tickets already issued keep their original amountPaidPaise -
verified in payment.test.ts / price.test.ts.

---

## Status codes

| Code | Meaning |
|---|---|
| 200 / 201 | Success |
| 400 | Validation error (see details) |
| 401 | Not authenticated |
| 403 | Authenticated but wrong role |
| 404 | Resource not found |
| 409 | Conflict (duplicate, sold out, already processed, closed) |
| 500 | Unexpected server error (never includes stack traces or secrets) |
