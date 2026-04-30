# Swasthomeo — Beta Phase 1 Build Plan
## Problem Statement
Build the Beta Phase 1 of Swasthomeo: a calm, structured family-health OS for a homeopathic practice. Scope is Admin + Doctor + Family dashboards with Firebase Auth, Firestore, Cloud Functions, strict security rules, audit logging, and a seeded Super Admin. No public signup, no API routes, no PDF storage, structured-only data, role-gated everywhere.
## Current State
* `C:\Users\R.A.NAVEENTHEJA\01swasthomeo` is empty.
* No existing Next.js or Firebase project files. Building from scratch.
* No Firebase project credentials known yet — placeholders + `.env.local.example` will be used; user must drop in real values before deploy.
## Tech Stack
* Next.js 14+ App Router, TypeScript (strict).
* Tailwind CSS for styling (dark theme tokens, generous spacing, muted teal accent).
* Firebase Web SDK v10 (Auth + Firestore) for client.
* Firebase Admin SDK + `firebase-functions` v2 for Cloud Functions.
* ESLint + Prettier; no test framework in beta (out of scope for this prompt).
* Font: refined geometric sans-serif via `next/font` (e.g. Space Grotesk) — not Inter/Roboto/Arial.
## Architecture Overview
* Client uses Firebase SDK directly; only privileged actions go through Callable Cloud Functions (`createUserAccount`, `deleteUserAccount`).
* Auth state is global via a `useAuth` hook backed by `onAuthStateChanged`. After login, role is read from `accounts/{uid}` and the user is redirected.
* Route protection via `useRequireRole` on each protected page (middleware in beta only redirects unauthenticated to `/login`; full role enforcement happens via hook + Firestore rules — middleware can't easily read Firestore).
* All write paths that mutate accounts go through Cloud Functions; all reads use SDK queries gated by Firestore rules.
* PIN gate is fully client-side (SHA-256 compare) but reads are also gated by Firestore rules so a wrong-PIN user couldn't query data even if they bypassed UI — they only see their own `familyId` records anyway.
## Data Model (Firestore)
Matches the spec exactly:
* `accounts/{uid}` — id, email, role, name, familyId?, passwordChanged, createdAt, createdBy.
* `subscriptions/{familyId}` — status (derived/cached), subscriptionStart, subscriptionEnd, history[].
* `familyMembers/{memberId}` — familyId, name, dob, gender, relation, pin (sha256 hex), pinChanged, isActive, createdAt.
* `consultations/{id}` — memberId, familyId, doctorId, date, type, plus first-visit fields, follow-up fields, prescription{}, status=complete, createdAt, updatedAt.
* `auditLogs/{id}` — action, performedBy {uid, name}, targetId, targetType, timestamp, snapshot. Written only by Cloud Functions.
## Folder Layout
Follows the spec's tree under `/app`, `/components`, `/lib`, `/hooks`, `/types`, `/middleware.ts`. Adds:
* `/functions` — Firebase Functions source (TypeScript), with its own `package.json` and `tsconfig.json`.
* `/firestore.rules`, `/firestore.indexes.json`, `/firebase.json`, `/.firebaserc`.
* `/scripts/seed.ts` — Admin-SDK seed for the Super Admin (idempotent guard).
* `/README.md` — setup, env, seeding, deploy, default credentials, security notes.
* `/.env.local.example` — Firebase web config + functions region.
## Build Steps (high level)
1. Initialize Next.js 14 + TypeScript + Tailwind + ESLint. Add Firebase SDK and dev deps.
2. Set up Tailwind theme: near-black background `#0D0D0D`, teal accent `#2DD4BF`, status chip tokens, generous spacing scale; load Space Grotesk via `next/font`.
3. `lib/firebase.ts` (client init), `lib/auth.ts`, `lib/firestore.ts` (typed read/write helpers per collection), `lib/functions.ts` (callable wrappers), `lib/hash.ts` (Web Crypto SHA-256), `lib/subscription.ts` (status from `subscriptionEnd`).
4. Types in `types/index.ts` covering all collections + Cloud Function payloads.
5. Hooks: `useAuth` (auth user + role + accounts doc + loading), `useRequireRole(role)`.
6. Pages:
    * `/` — Home: dark, tagline, single Login button.
    * `/login` — email + password.
    * `/admin` — overview cards + alerts + recent activity + quick actions.
    * `/admin/families` — family table, filters, search, Create/Edit/Delete modals (Edit modal is tabbed: Account, Members, Subscription).
    * `/admin/staff` — staff table, filters, search, Create/Edit/Delete modals; Super Admin protections in UI (locked role/email, no delete).
    * `/doctor` — patient list (active subs only).
    * `/doctor/[familyId]` — member list.
    * `/doctor/[familyId]/[memberId]` — file view + history + new consultation flow (4 strict steps, no skipping).
    * `/family` — member cards + first-login password modal + expired-screen if applicable.
    * `/family/[memberId]` — PIN gate then medical record view (read-only, family-facing fields only).
7. Shared components: `PasswordChangeModal`, `SubscriptionExpiredScreen`, UI primitives (Button, Modal, Table, Input, Badge, StatusChip).
8. Firestore Security Rules: copy spec verbatim into `firestore.rules`, plus an explicit guard preventing deletion or role/email mutation of the Super Admin account doc.
9. Cloud Functions (`/functions/src/index.ts`):
    * `createUserAccount` — admin-only, creates Auth user, writes `accounts`, writes `subscriptions` if role=user (validates initial duration ∈ {2,4,6,12}), writes audit log.
    * `deleteUserAccount` — admin-only, blocks Super Admin, deletes Auth user and Firestore docs (cascades family→members→consultations for user role; for staff preserves consultations), writes audit log first.
    * `extendSubscription` — admin-only, validates months ∈ {2,4,6,12}, recalculates `subscriptionEnd` from current end (not today), appends to `history`, audit log. (Adds this since security rules block client writes to subscriptions.)
    * `updateAccount` — admin-only edit account fields (name, email, role) and reset password (sets `passwordChanged: false`); blocks edits to Super Admin role/email.
    * `manageFamilyMember` — admin/doctor create+edit; admin-only resetPin, softDelete, hardDelete (cascades consultations); audit log first.
    * All functions: HTTPS Callable v2, region `us-central1` (configurable), Admin SDK for verifying caller role from Firestore.
10. `scripts/seed.ts` — uses Admin SDK with service account JSON (path via env var) to create `admin@swasthomeo.com` / `Admin@1234` (`passwordChanged: false`, role admin), guarded if it exists. Logs guidance to change password.
11. README — setup, .env values, seeding instructions, deploy commands, default credentials warning, security model summary.
## Decisions / Clarifications
* Subscription writes must go through a Cloud Function because rules limit client writes to admin SDK only — adding `extendSubscription` keeps the audit log and validation server-side.
* Account email/role/password edits also need a server function (Firebase Auth email/password updates require Admin SDK from a non-current-user context) — `updateAccount` handles all of these.
* Member CRUD: Firestore rules already allow doctor+admin to write `familyMembers` directly, so basic create/edit can be client-side. However, hard-delete must cascade consultations — that runs through `manageFamilyMember` for atomicity and audit.
* PIN comparison happens client-side for UX, but Firestore rules still gate all reads by `familyId == request.auth.uid`. The PIN provides per-member privacy within a family; it isn't a security boundary against other families (rules already enforce that).
* 5-attempt cooldown for PIN: frontend-only state in `PinGate.tsx` (per spec).
* Consultation immutability: enforced by rules (`update` requires admin); UI shows read-only views post-submit.
* Subscription `status` is derived on read in helpers; we still store a cached value updated on extension and on relevant function calls, with the canonical truth being `subscriptionEnd` vs now.
## Out of Scope (designed for, not built)
* `caseRecords` (Sections 1–20) collection.
* LabTech / Receptionist dashboards.
* Cloud Scheduler expiry job and reminder/notification functions.
* Full audit log viewer page (admin overview only shows last 10).
* SMS/email integrations, analytics, timeline.
## Risks & Mitigations
* Risk: missing Firebase project — mitigation: ship `.env.local.example` and a clear README; the app will fail-fast with a friendly message if config is missing.
* Risk: large surface area means surface bugs — mitigation: keep types strict, centralize Firestore access in `lib/firestore.ts`, callable wrappers in `lib/functions.ts`.
* Risk: rules vs. function overlap — mitigation: rules deny by default; Cloud Functions are the only mutation path for account-shaped data.
## Deliverable
A runnable Next.js project in `01swasthomeo/` plus a `functions/` package, Firebase config files, security rules, seed script, and README — ready for the user to plug in their Firebase project, run `npm install`, seed, and run `npm run dev`.