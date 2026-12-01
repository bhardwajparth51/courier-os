# CourierOS — Franchise Operations Management System

CourierOS is a full-stack courier franchise operations management platform built with **Next.js App Router**, **Prisma + PostgreSQL**, **NextAuth v5**, and **Zod**. It supports multi-role franchise workflows including shipment booking, dynamic rate calculation, hub scanning and dispatch manifests, last-mile delivery runs with Proof of Delivery (POD), CRM, cashbook/COD/GST finance, and administrative RBAC settings.

> **Synthetic Demo Data Notice:** All seeded users, customers, employees, branches, GST numbers, and shipments in `prisma/seed.ts` (and demo fallback helpers) are **100% synthetic demo data** created solely for local testing and evaluation. Do not treat any seeded names, addresses, phone numbers, GSTINs, or AWB numbers as real customer or franchise records.

---

## Architecture Overview

- **Frontend & Server Rendering (`app/`, `components/`):** Next.js 16 App Router with React 19, TypeScript (strict mode), and role-scoped portals (`/owner/*`, `/employee/*`, `/customer/*`).
- **Authentication & Route Protection (`lib/auth.ts`, `proxy.ts`):** NextAuth v5 (`Credentials` provider + JWT session strategy + Prisma adapter). `proxy.ts` enforces session checks and role-based route boundaries for pages and returns JSON `401` for unauthenticated `/api/*` requests (except `/api/auth`, `/api/health`, and `/api/tracking`).
- **Server-Side Auth & RBAC Guards (`lib/auth-guard.ts`, `lib/services/rbac.service.ts`):** Every protected API route validates the session via `requireSession()`, `requireRole()`, and/or `requirePermission(module, action)` backed by the database `Permission` matrix (with safe defaults when unseeded).
- **Database & Services (`prisma/schema.prisma`, `lib/services/*`):** PostgreSQL via Prisma 7 (`@prisma/adapter-pg` + `pg`) across normalized domains (Shipments, TrackingEvents, Customers, Employees, Pickups, CourierBags, DeliveryRuns, CashSessions, Expenses, CODSettlements, RateCards, AuditLogs).
- **Validation & Pricing (`lib/validation/*`, `lib/pricing.ts`, `lib/services/rate-engine.service.ts`):** Zod schemas validate write/query payloads with structured `400` responses. Quick booking estimates (`lib/pricing.ts`, used by `CreateShipmentWizard` and `ShipmentService.createShipment`) round to whole INR, whereas zone-slab freight quotes (`lib/services/rate-engine.service.ts`, used by `/api/rates/calculate`) evaluate DB-configured weight slabs with 2-decimal precision; both engines share `DEFAULT_SURCHARGE_RATES` and `calculateVolumetricWeight`.

---

## Role Matrix

| Role | Portal Scope | Permissions Summary |
| --- | --- | --- |
| `OWNER` | `/owner/*` | Full read, write, and delete access across all modules (`bookings`, `customers`, `finance`, `reports`, `dispatch`, `settings`, `rates`, `master-data`, `employees`, `audit`) |
| `MANAGER` | `/employee/*` | Read/write on bookings, customers, finance, dispatch, employees; read-only on reports, settings, rates, master-data, audit |
| `COUNTER_STAFF` | `/employee/*` | Read/write on bookings and customers; read-only on dispatch, rates, master-data |
| `DELIVERY_STAFF` | `/employee/*` | Read on bookings; read/write on dispatch and last-mile delivery runs/POD |
| `ACCOUNTS` | `/employee/*` | Read/write on finance; read-only on bookings, customers, reports, rates, master-data, audit |
| `READ_ONLY` | `/employee/*` | Read-only access across operational and reporting modules |
| `EMPLOYEE` *(legacy)* | `/employee/*` | Backward-compatible counter/dispatch staff role (bookings, customers, dispatch read/write; rates, master-data read) |
| `CUSTOMER` | `/customer/*` | Self-service booking, own-shipment tracking/details, saved addresses, and invoices (`403` on staff/admin endpoints) |

---

## Demo Login Setup (`ALLOW_DEMO_AUTH`)

Demo account fallback in `lib/auth.ts` is **disabled by default**. When a database user record exists for an email, authentication strictly verifies the `bcrypt` password hash and never falls back to plaintext demo credentials.

To enable static demo credentials in local development when the database is unavailable or unseeded, set:

```env
ALLOW_DEMO_AUTH="true"
```

Seeded synthetic demo accounts (`npm run db:seed`):
- **Owner:** `owner@dtdc.demo` / `owner123`
- **Employee:** `emp1@dtdc.demo` / `emp123`
- **Customer:** `cust1@dtdc.demo` / `cust123`

Optional public tracking demo fallback (when an AWB is not found in DB) is also gated behind `ALLOW_DEMO_FALLBACK="true"` (otherwise `GET /api/tracking/[awb]` returns `404`).

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables (`.env.local`):**
   ```env
   DATABASE_URL="postgresql://user:password@localhost:5432/courieros?schema=courieros"
   DIRECT_URL="postgresql://user:password@localhost:5432/courieros?schema=courieros"
   AUTH_SECRET="replace-with-a-long-random-secret"
   # Optional for local demo testing without DB:
   # ALLOW_DEMO_AUTH="true"
   # ALLOW_DEMO_FALLBACK="true"
   ```

3. **Initialize database & seed synthetic demo data:**
   ```bash
   npx prisma generate
   npm run db:push
   npm run db:seed
   ```

4. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3001](http://localhost:3001).

---

## Scripts: Typecheck, Lint, Test & Build

```bash
npm run typecheck   # Run TypeScript compiler check (tsc --noEmit)
npm run lint        # Run ESLint across the repository
npm test            # Run Vitest unit, API/RBAC, and accessibility tests
npm run build       # Generate Prisma client and build production Next.js bundle
```
