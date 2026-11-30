# AutoCare Pro — Full-Stack Car Service & Booking Platform

AutoCare Pro is a full-stack automotive maintenance, bay scheduling, and workshop operations platform built with React, TypeScript, Tailwind CSS, Motion, Express, Firebase Authentication, Cloud Firestore, Recharts, Zod, and Google Maps Platform.

## Architecture Overview

- **Frontend (`src/`)**: React 19 + TypeScript SPA with Vite, Tailwind CSS v4 (dark automotive `#071426` / `#0D1B2D` + light mode toggle), Motion animations respecting `prefers-reduced-motion`, React Hook Form + Zod validation, and Recharts analytics.
- **Backend (`server.ts`)**: Express server serving Vite middleware in development and static production assets from `dist/`, plus authenticated API routes (`/api/health`, `/api/payments/config`, `/api/payments/create-intent`, `/api/payments/verify`, `/api/notifications/email`) verified via Firebase Admin ID tokens (`verifyIdToken`) with sliding-window rate limiting and Zod input validation.
- **Database & Auth**: Firebase Authentication (Google Sign-In + Email/Password) and Cloud Firestore governed by strict schema-validated security rules (`firestore.rules`, documented in `firebase-blueprint.json` and `security_spec.md`).
- **Real-Time Slot Locking**: Atomic Firestore `runTransaction` writes a PII-free `slotReservations` lock alongside each booking, preventing double bookings across concurrent customers.

## Environment Variables

Copy `.env.example` or configure the following secrets in your deployment environment:

| Variable | Required | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | Optional | Injected by AI Studio runtime |
| `APP_URL` | Runtime | Public hosting URL |
| `VITE_GOOGLE_MAPS_API_KEY` | Optional | Enables interactive Google Maps embed on Contact & Booking pages |
| `STRIPE_SECRET_KEY` | Optional | Enables live Stripe `PaymentIntent` creation and verification (`requires_configuration` when unset) |
| `RESEND_API_KEY` | Optional | Enables transactional email notifications via Resend (in-app notifications always work) |
| `EMAIL_FROM` | Optional | Sender address for Resend transactional emails |

> **Note on Security Rules**: Generated `firestore.rules` enforce strict ownership isolation, role-based access control (`customer`, `mechanic`, `service_manager`, `admin`), atomic slot reservation checks, and field-level validation. Please review and audit `firestore.rules` before broad production rollout.

## Local Development & Scripts

```bash
npm install
npm run dev      # Starts Express + Vite dev server on port 3000
npm run lint     # TypeScript type-check (tsc --noEmit)
npm test         # Runs Vitest unit & security rule invariant tests
npm run build    # Builds production frontend into dist/
npm start        # Runs Express production server (node server.ts)
```

## Database & Rules Verification

Lint Firestore security rules locally:

```bash
npx eslint firestore.rules
```

## Backup & Operations Guidance

- **Firestore Managed Backups**: Configure scheduled daily Cloud Firestore exports in Google Cloud / Firebase Console to a regional Cloud Storage bucket for point-in-time recovery.
- **Initial Catalog Seeding**: Signing in with the bootstrapped administrator account automatically seeds all 14 core services, 3 maintenance packages, 3 workshop locations, 4 certified mechanics, 3 promotional codes, and baseline workshop settings if the catalog is empty.
