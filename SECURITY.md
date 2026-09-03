# Security

## Threat model summary

Anyone can view the public site and register. Only authenticated
ADMIN/SUPER_ADMIN accounts can approve payments, scan QR codes, or
change configuration. The frontend is treated as untrusted UI only -
every security-relevant decision (price, capacity, payment status, ticket
validity, role) is made and enforced by the backend.

## Role authorization

Two roles: SUPER_ADMIN (full system control) and ADMIN (operational:
approve/reject payments, scan QR codes, check in attendees, view reports).
There is no separate mandatory Editor role - Super Admin owns all
configuration.

Enforcement happens in backend/src/middleware/auth.ts via
requireRole(...), applied per-router (/api/admin/* requires ADMIN or
SUPER_ADMIN; /api/super-admin/* requires SUPER_ADMIN only). This is
independent of anything the frontend hides or shows. Verified in
backend/src/tests/authorization.test.ts, including an explicit test that
a forged role field smuggled into a request body has no effect - role
comes only from the authenticated session, never from client input.

## Passwords and sessions

- Passwords hashed with Argon2id (backend/src/auth/authService.ts),
  never stored in plaintext.
- Sessions are opaque random tokens in HTTP-only, SameSite=Lax cookies
  (Secure in production), stored server-side in memory with a 12-hour
  expiry. Not readable or forgeable from JavaScript.
- Login is rate-limited (10 attempts / 15 minutes / IP) to slow brute force.
- Disabled admin accounts are rejected at login and at every subsequent
  authenticated request (attachAdmin checks admin.active on every call).

## Price and payment integrity

- The client can never set the official ticket price. Registration always
  reads event.ticketPricePaise from the backend; payment submission
  always stores amountExpectedPaise from the backend's current price,
  never from the request body.
- Already-issued tickets retain their original amountPaidPaise forever,
  even after a Super Admin changes the current price. Verified in
  backend/src/tests/price.test.ts.
- No payment gateway exists in this system. Payments are always manually
  verified by an authorized admin against the real bank/UPI account before
  a ticket is issued - the platform only records claims and verification
  state.

## QR / ticket security

- The QR code encodes only an opaque, cryptographically random credential
  (32 bytes via crypto.randomBytes, backend/src/utils/crypto.ts) - never
  a sequential ID, and never PII (no name, phone, email, or payment data).
- The backend stores a SHA-256 hash of the credential for scan-time lookup,
  plus the raw credential (used only to re-render the QR image when the
  ticket owner reopens their own ticket page). The raw credential is never
  included in any admin-facing list/detail JSON response - stripped
  explicitly in every admin route (routes/admin.ts) and verified during
  manual API testing.
- A ticket is checked in at most once. The scan -> validate -> check-in
  sequence is wrapped in an event-scoped mutex
  (backend/src/locks/mutex.ts) so two simultaneous scans of the same
  ticket cannot both succeed. Verified directly in
  backend/src/tests/checkin.test.ts by firing two concurrent scan
  requests at the same credential and asserting the results are always
  exactly one VALID and one ALREADY_USED.
- Scanning a random/fabricated credential returns NOT_FOUND, never
  VALID. Scanning a cancelled ticket returns CANCELLED. Scanning a
  ticket that belongs to a different event returns WRONG_EVENT. All
  verified in tests.
- Server/network errors during scanning never grant entry - the scanner UI
  explicitly shows "Unable to connect to validation server" and blocks
  approval rather than failing open.

## Idempotency (no double-tickets from retries or double-clicks)

Payment approval is wrapped in a per-payment mutex and checks for an
existing ticket before creating a new one. A retried request (e.g. after a
client-side timeout) or a literal double-click both return the same ticket
instead of creating two. Verified with a concurrent-approval test in
backend/src/tests/payment.test.ts.

## Capacity and duplicate registration

Registration capacity is enforced inside an event-scoped mutex so
concurrent requests near the capacity boundary cannot collectively exceed
maxTickets. Verified by firing more concurrent registration attempts than
remaining capacity and asserting exactly the right number succeed
(backend/src/tests/registration.test.ts). Duplicate registration for the
same collegeId + event is also rejected server-side, never relying on a
frontend check.

## File uploads (payment proof)

- MIME type and extension are both validated against an allowlist
  (PNG/JPEG/WEBP only).
- Stored filenames are fully server-generated random hex, never derived
  from user input, which prevents path traversal.
- Files are stored outside any publicly-served directory and are only
  readable through an authenticated admin-only route
  (GET /api/admin/payments/:id/proof), which additionally validates the
  stored reference against a strict filename pattern before reading from
  disk.
- Screenshot upload is optional; the core payment workflow works without it.

## Google Sheets credentials

GOOGLE_CLIENT_EMAIL and GOOGLE_PRIVATE_KEY exist only in backend
environment variables and are read only by
backend/src/repositories/googleSheetsTableStore.ts. They are never sent
to the frontend, never included in any API response, and Vite (which
inlines only VITE_-prefixed variables) has no access to them by
construction.

## Error handling

The global error handler (backend/src/middleware/errorHandler.ts) never
returns stack traces, internal file paths, or secrets to the client -
unexpected errors are logged server-side and returned to the client as a
generic "Something went wrong" message.

## Known dependency advisories

`npm audit` reports moderate advisories in transitive dependencies of
`vitest`/`esbuild` (dev-only) and `googleapis` (via an outdated `uuid`
range in `gaxios`/`googleapis-common`). These require major version bumps
that were deferred to avoid destabilizing a freshly-built codebase; before
running a real event, run `npm audit` again and update these to their
latest compatible majors.

## What this document is not

This is an engineering summary of the controls actually implemented and
tested in this codebase, not a formal audit or a legal compliance
statement. Before running a real event, have someone independent review
the deployed configuration (see DEPLOYMENT.md's production checklist),
particularly the Google Sheets sharing permissions and the strength of
real admin passwords.
