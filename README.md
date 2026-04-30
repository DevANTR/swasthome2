# Swasthomeo — Beta Phase 1
A calm, structured family-health operating system for homeopathic practices.
Built with Next.js 14 (App Router), TypeScript, Tailwind, Firebase Auth + Firestore, and Firebase Cloud Functions.
> *A system that remembers.*
## What's in this beta
- Home + Login (no public sign-up — ever).
- Admin dashboard: family accounts, staff accounts, subscriptions (extend in 2/4/6/12-month blocks), member CRUD with soft- and hard-delete.
- Doctor dashboard: patient list (active subscriptions only), member files, **strict 4-step consultation form** (no skipping, no drafts).
- Family dashboard: member list, first-login forced password change, per-member 4-digit PIN gate (SHA-256 hashed), read-only medical view.
- Firestore Security Rules with Super Admin guard.
- Cloud Functions for all privileged operations (accounts, subscriptions, members) with audit logging.
- Seed script for the Super Admin.
- Vitest tests for utilities, role tokens, validators, and a few component smoke tests.
## Architecture & key design choices
### Role tokens — opaque on disk, friendly in UI
The product spec lists roles as `admin / doctor / labTech / receptionist / user`. To make role values harder to spoof from outside, the on-disk values are opaque tokens. The UI always renders human-friendly labels via `roleLabel()`.
| Role | Token (Firestore + Auth + Rules) | UI label |
|------|----------------------------------|----------|
| Admin | `swh_steward_5x` | Admin |
| Doctor | `swh_clinician_3p` | Doctor |
| Lab Technician | `swh_labwright_7q` | Lab Technician |
| Receptionist | `swh_concierge_4m` | Receptionist |
| Family | `swh_kin_9z` | Family |
The single source of truth is `types/roles.ts`. The Cloud Functions package mirrors them in `functions/src/roles.ts`, and `firestore.rules` references them directly. Changing a token is a breaking change requiring a Firestore migration AND a rules update.
### Privileged paths go through Cloud Functions
- `createUserAccount` — admin-only, creates Auth + accounts doc + (for family) subscription.
- `deleteUserAccount` — admin-only, blocks Super Admin, cascades family→members→consultations; preserves consultations for staff deletion.
- `updateAccount` — admin-only, including password reset; locks Super Admin email/role.
- `extendSubscription` — admin-only, validates months ∈ {2,4,6,12}, extends from current end date.
- `manageFamilyMember` — create/update/resetPin/softDelete/hardDelete (cascades consultations) with audit-before-destruction.
Firestore rules deny direct client writes to `subscriptions` and `auditLogs`, and only allow self-update of the `passwordChanged` flag on one's own `accounts` doc.
### Super Admin protection (defence in depth)
The seeded `admin@swasthomeo.com` is protected by THREE independent guards:
1. UI: locked email/role fields, disabled delete button, "🔒 Super" badge.
2. Cloud Functions: `ensureSuperAdminProtection()` blocks delete and email/role mutation.
3. Firestore Rules: `isSuperAdminDoc()` rejects deletion and email/role changes even if a function bug got past guard #2.
## Getting started
### 1. Install dependencies
```bash
npm install
npm --prefix functions install
```
### 2. Configure Firebase
1. Create a Firebase project and enable Email/Password Auth + Cloud Firestore.
2. Copy your web SDK config into `.env.local`:
```bash
cp .env.local.example .env.local
# edit and fill in NEXT_PUBLIC_FIREBASE_*
```
3. Update `.firebaserc` with your project id (or run `firebase use --add`).
4. Deploy Firestore rules + indexes:
```bash
npm run rules:deploy
```
### 3. Seed the Super Admin
Download a service-account JSON for the project and point `GOOGLE_APPLICATION_CREDENTIALS` at it (or leave at `./service-account.json`):
```bash
npm run seed
```
You'll see:
```
=== Seed complete ===
Email:    admin@swasthomeo.com
Password: Admin@1234   (change immediately on first login)
```
> ⚠️ The seed default password is well-known. Sign in once and the app's mandatory first-login modal will force a change. Rotate this before any other accounts are created.
### 4. Build + deploy Cloud Functions
```bash
npm run fns:build
npm run fns:deploy
```
### 5. Run locally
```bash
npm run dev
```
Open http://localhost:3000, click Login, sign in with the Super Admin, and change the password when prompted.
## Default credentials
| Role | Email | Password | Note |
|------|-------|----------|------|
| Super Admin | `admin@swasthomeo.com` | `Admin@1234` | **Must be changed immediately on first login.** |
## Tests
```bash
# Frontend + lib + types tests (Vitest + jsdom + React Testing Library)
npm test
# Cloud Functions tests (Vitest, Node env)
npm run fns:test
```
The tests cover:
- SHA-256 PIN hashing matches well-known vectors and the server-side default.
- Subscription status, expiry math, and the strict 2/4/6/12 month whitelist.
- Role-token mapping, label rendering, and route routing — including assertions that opaque tokens are NOT the common strings (`"admin"`, `"doctor"`, `"user"`).
- Cloud Function validators: month whitelist, email/password rules, role validation, and Super Admin protection.
- A few component smoke tests (Home, Badge, StatusChip).
## Folder layout (high level)
```
/app            ← Next.js App Router pages
/components     ← UI primitives + admin / doctor / family / shared widgets
/lib            ← firebase init, auth, firestore helpers, hash, subscription, dates
/hooks          ← useAuth, useRequireRole
/types          ← Account, Consultation, Subscription, FamilyMember, AuditLog, RoleToken
/functions      ← Firebase Functions (separate package)
/scripts/seed.ts← One-shot Super Admin seed
firestore.rules
firestore.indexes.json
firebase.json
.firebaserc
```
## Hard constraints (enforced)
- **No public sign-up** — accounts are created only by an admin via `createUserAccount`.
- **No Next.js API routes** — Firebase SDK + Cloud Functions only.
- **No PDF storage** — every field is structured.
- **No skipping the consultation form** — each step is gated by required-field validation.
- **No client-side account creation** — Firestore rules disallow it; the only path is the callable function.
- **No deletion of the seeded Super Admin** — guarded in UI, Cloud Functions, and Firestore Rules.
- **PINs stored as SHA-256 hex only** — never plaintext, never logged.
- **Subscription extensions only in {2, 4, 6, 12} months** — rejected at the Cloud Function level.
- **Staff deletion preserves consultations** — `doctorId` records remain as historical data.
- **All admin actions are audited** to `auditLogs` with `performedBy`, target, and a snapshot.
## What's NOT in this beta
- Full structured case-taking (Sections 1–20 of the homeopathic proforma) — Phase 2 (`caseRecords` collection).
- LabTech / Receptionist dashboards — Phase 2.
- Cloud Scheduler expiry job and reminder/notification functions — Phase 3.
- Full audit-log viewer — only "last 10" appears on the admin overview.
- SMS/email notifications, analytics, family timeline — Phase 4.
## Co-authoring
This beta scaffold was co-authored with the Oz agent (`Co-Authored-By: Oz <oz-agent@warp.dev>`).
