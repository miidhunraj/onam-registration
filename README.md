# Onam 2026 — Festival Registration & Digital Entry Pass System

A production-oriented, full-stack registration and digital ticketing platform developed for a college Onam festival.

The platform allows students to register for the festival, submit external UPI payment details, and receive a digital entry pass after manual payment verification by an authorized administrator. Each pass contains a secure QR code that can be scanned for attendee verification and one-time check-in.

**This is a real, working full-stack application — not a prototype.**

Every implemented action is connected to a real backend operation, with server-side authorization and backend-authoritative registration, payment, and check-in workflows.

## Project Overview

The Onam 2026 Registration System was built to simplify festival registration and attendee management while maintaining control over payment verification and event entry.

Instead of integrating a payment gateway, the platform uses an external UPI payment workflow. Administrators manually verify payments against the actual bank or UPI account before approving registrations and issuing entry passes.

## Key Features

### 1. Student Registration
- Online festival registration.
- Registration data managed by the backend.
- Server-side validation of registration details.
- Backend-controlled event pricing and capacity.

### 2. Manual Payment Verification
- External UPI payment workflow.
- No integrated payment gateway.
- Students submit payment information.
- Authorized administrators manually verify payments.
- Digital entry passes are issued only after successful approval.
- Payment approval is protected by server-side authorization.

### 3. Digital Entry Pass
- Automatic digital pass issuance after payment approval.
- Secure QR code associated with the approved ticket.
- QR-based attendee verification.
- One-time check-in enforcement.
- Duplicate check-ins are prevented through backend logic.

### 4. Role-Based Administration

The platform implements two administrative roles:

| Role | Permissions |
|---|---|
| SUPER_ADMIN | Full system control, pricing, website content, admin and scanner management |
| ADMIN | Payment approval, QR scanning and attendee check-in |

Role permissions are enforced on the server, not simply hidden or restricted in the frontend.

### 5. QR Code Scanning
- Scan digital entry passes.
- Verify ticket validity through the backend.
- Check in attendees.
- Prevent repeated use of the same ticket.
- Handle simultaneous check-in requests using an in-process keyed mutex.

### 6. Backend-Authoritative Operations

Critical operations are controlled by the backend:

- Event pricing.
- Registration capacity.
- Payment status.
- Payment approval.
- Ticket issuance.
- QR validation.
- Attendee check-in.

The frontend cannot independently authorize payments or modify trusted ticket states.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, TypeScript |
| Styling | Tailwind CSS |
| Backend | Node.js, Express, TypeScript |
| Storage | Google Sheets, Local JSON Store |
| Authentication & Authorization | Server-side role-based access control |
| Ticketing | QR Code Generation and Validation |
| Concurrency | In-process Keyed Mutex |
| Development | npm, TypeScript |

## Project Architecture

The application is organized into separate frontend and backend applications.

```text
onam-registration/
│
├── backend/
│   └── Node.js + Express + TypeScript API
│
├── frontend/
│   └── React + Vite + TypeScript + Tailwind CSS
│       ├── Public Registration Portal
│       └── Administrative Portals
│
├── README.md
├── SETUP.md
├── DEPLOYMENT.md
├── API_DOCUMENTATION.md
└── SECURITY.md
```

### Backend

The backend handles registration, payment verification, authorization, storage operations, QR ticketing, and attendee check-in.

### Frontend

The frontend provides the public registration experience and administrative interfaces for authorized users.

## Storage Architecture

The application uses a storage abstraction called `TableStore`.

It supports two storage implementations:

| Storage Driver | Purpose |
|---|---|
| Local JSON Store | Local development |
| Google Sheets | Production storage |

Google Sheets is accessed exclusively by the backend. The browser never communicates directly with the Google Sheets storage layer.

The storage abstraction allows the same business logic to work with either storage implementation.

## Security & Reliability

Security and backend consistency are central design considerations.

### Server-Side Authorization
- Separate SUPER_ADMIN and ADMIN permissions.
- Administrative operations are authorized on the backend.
- Sensitive operations cannot rely on frontend role restrictions alone.

### Payment Integrity
- Payment claims are not treated as verified payments.
- Administrators manually confirm actual UPI/bank transactions.
- Payment approval is handled by the backend.

### Ticket Integrity
- Ticket issuance depends on payment approval.
- QR check-in is backend-authoritative.
- Each ticket can only be checked in once.

### Concurrency Handling
Google Sheets does not provide database-style transactions. To protect critical operations, the application uses an in-process keyed mutex.

The mutex is used to coordinate:
- Payment approval.
- QR ticket check-in.

This helps make these operations atomic and idempotent within the running backend process.

### Automated Tests

The project includes tests covering authorization, payment approval, and check-in behavior.

Relevant test files:

```text
backend/src/tests/
├── authorization.test.ts
├── checkin.test.ts
└── payment.test.ts
```

The tests include simultaneous requests against the same payment or ticket to verify that duplicate operations are handled correctly.

**Important deployment consideration:** The in-process mutex coordinates operations within one backend process. It does not provide distributed locking across multiple backend instances. A multi-instance deployment would require a shared locking or transactional storage strategy.

## Local Development Setup

### Prerequisites

- Node.js
- npm
- Git

### 1. Clone the Repository

```bash
git clone <YOUR_REPOSITORY_URL>
cd onam-registration
```

Replace the repository URL with your actual GitHub repository URL.

### 2. Start the Backend

```bash
cd backend
npm install
cp .env.example .env
npm run seed
npm run dev
```

Backend development server:

```text
http://localhost:4000
```

The default `STORAGE_DRIVER=local` configuration supports local development without Google Sheets setup.

### 3. Start the Frontend

Open another terminal:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Frontend development server:

```text
http://localhost:5173
```

### 4. Development Login Credentials

The seed command creates development accounts.

| Role | Email | Password |
|---|---|---|
| SUPER_ADMIN | superadmin@onam.dev | ChangeMe123! |
| ADMIN | admin@onam.dev | ChangeMe123! |

**Security warning:** These are development-only credentials. Never use them in production.

## Documentation

The repository includes separate documentation for setup, deployment, API usage, and security.

| Document | Description |
|---|---|
| [SETUP.md](./SETUP.md) | Complete local development setup and Google Sheets configuration |
| [DEPLOYMENT.md](./DEPLOYMENT.md) | Frontend and backend deployment instructions |
| [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) | API endpoints and request/response structures |
| [SECURITY.md](./SECURITY.md) | Security model and testing details |

## Payment Workflow

```text
Student Registration
        |
        v
External UPI Payment
        |
        v
Payment Information Submitted
        |
        v
Admin Manually Verifies Payment
        |
        v
Payment Approved
        |
        v
Digital Entry Pass Issued
        |
        v
QR Code Scanned at Event
        |
        v
Backend Validates Ticket
        |
        v
One-Time Attendee Check-In
```

## Design Philosophy

The platform was designed around four core principles:

1. **Payment authenticity:** A submitted payment claim is not equivalent to a confirmed transaction.
2. **Backend authority:** Critical registration and ticket operations are controlled by the server.
3. **Role separation:** Administrative permissions are clearly divided between system management and event operations.
4. **Reliable entry management:** QR-based check-in prevents the same ticket from being used repeatedly.

## Project Information

**Project:** Onam 2026 Registration System

**Project Type:** Full-Stack Web Application

**Purpose:** College Festival Registration and Digital Entry Management

**Frontend:** React + TypeScript

**Backend:** Node.js + Express + TypeScript

**Storage:** Google Sheets / Local JSON Store

**Payment Method:** External UPI with Manual Verification

**Ticket Verification:** QR Code-Based Check-In

**Developer:** Midhun Raj

---

<p align="center">
  <strong>ONAM 2026</strong><br>
  Registration • Payment Verification • Digital Entry
  <br><br>
  Designed and developed by <strong>Midhun Raj</strong>
</p>
