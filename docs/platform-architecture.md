# Lukulu Recordings — Platform Architecture & Technical Audit

**Customer-facing Brand:** Lukulu Recordings  
**Brand Positioning:** Music. Education. Technology.  
**Divisions:** Record Label (`/label`), Academy (`/academy`, `/apply`), Store (`/store`), My Account (`/account`)

---

## 1. Platform Structure & Navigation

The public navigation bar is unified around four primary customer destinations plus the Lukulu Recordings brand home link (`/`):

1. **Record Label (`/label`)** — Confirmed catalogue links (Beatport, Traxsource, Lukulu Recordings, LabelRadar), live moderated `/api/news` updates, verified roster overview, publishing/distribution transparency, and structured demo submissions. Legacy `/news` remains active as an attributed news monitor.
2. **Academy (`/academy` & `/apply`)** — Lukulu Education ("Learn. Create. Produce.") covering FL Studio Course, Music Business, interactive Lukulu DAW Simulator lab, Live Lessons overview, the proposed R10,000 three-month flagship package (`academy_flagship_10k`), existing monthly memberships (`plan_basic`, `plan_pro`, `plan_vip`), student intake registration, and Google AI Student Offer governance tracking.
3. **Store (`/store`)** — Unified marketplace catalogue with category filters (`Beats & Music`, `VST Plugins & Software`, `Digital Packs & Tools`, `Production & Services`), search, item inspection drawer, server-mapped Stripe checkout (`CheckoutButton`), and creative consultation enquiries.
4. **My Account (`/account` & `/student*`)** — Shared customer portal across all three divisions showing memberships, Stripe Billing Portal access, entitlements, orders/invoices, verified user submissions (`/api/account`), Academy/DAW lab status, Google Drive Studio Vault, Gmail Inbox Desk, and the Platform Status Audit view.

### Separate Internal Applications (Excluded from Public Nav)
- **Lukulu HQ / Label Office** — Internal administration and staff operations workspace; intentionally kept separate from public navigation.
- **Nasto AI Studio** — Separate AI/production workspace; intentionally kept separate from public navigation.

---

## 2. Shared Authentication & Persistence Architecture

The platform preserves dual authenticators cleanly without breaking existing Stripe commerce or Google Workspace features:

| Concern | Primary Provider | Server Enforcement |
| :--- | :--- | :--- |
| Store & Academy Commerce (`orders`, `memberships`, `entitlements`, `invoices`) | Supabase Auth (PKCE magic-link OTP) + Stripe Webhook (`api/stripe-webhook.ts`) | Verified via `verifySupabaseUser` (`Authorization: Bearer <jwt>`) and PostgreSQL RLS |
| Google Drive Studio Vault & Gmail Inbox Desk | Firebase Google OAuth (`src/lib/googleDrive.ts`) | Google Workspace tokens sent directly via OAuth scopes; identity verified server-side via Firebase Identity Toolkit `accounts:lookup` |
| Shared Account Summary (`GET /api/account`) | Supabase JWT or Firebase ID Token | Strictly requires verified token (`401 AUTH_REQUIRED` when unauthenticated); filters enquiries/submissions by caller's verified email unless `STAFF_ADMIN_EMAILS` matches |
| Student Applications (`api/applications.ts`) | Public `POST` with validation & server-assigned statuses; Authenticated `GET` | `GET /api/applications` enforces `401 AUTH_REQUIRED` when unauthenticated and returns only caller-owned applications or full inbox for verified staff |

### Role Derivation
Roles are derived purely from server-verified claims (`deriveAccountRoles`):
- **Customer** (signed-in buyer or applicant)
- **Academy Student** (active membership/enrolment verified by server/webhook)
- **Artist / Applicant** (verified submission on `/label`)
- **Staff / Label Admin** (server env `STAFF_ADMIN_EMAILS` verified match only — never assignable from public registration)

---

## 3. Feature Implementation Classification

| Area | Division | Status | Notes |
| :--- | :--- | :--- | :--- |
| Unified 4-item navigation & Lukulu Recordings branding | Platform | `VERIFIED IN CODE` | Implemented across `Navbar`, `Footer`, `HomePage`, `ServiceGateway`, and `App.tsx`. |
| Stripe checkout & webhook-synced entitlements | Store & Academy | `VERIFIED IN CODE` | Server-controlled price catalogue (`api/_lib/catalog.ts`), idempotent webhooks, Billing Portal (`api/billing-portal.ts`). |
| Student intake (`POST/GET /api/applications`) & ownership guard | Academy | `VERIFIED IN CODE` | Validated intake, server-enforced read authentication, no forged IDs/letters. |
| Lukulu DAW Simulator (educational step sequencer, arrangement & mixer) | Academy | `VERIFIED IN CODE` | Client-side Web Audio API practice lab; clearly identified as an Academy learning tool rather than FL Studio. |
| Record Label catalogue links & moderated feed (`/api/news`) | Record Label | `VERIFIED IN CODE` | Approved sources only (Beatport, Traxsource, Instagram, Facebook, LabelRadar). |
| R10,000 Three-Month Flagship Course (`academy_flagship_10k`) | Academy | `PROPOSED` | Pre-wired in `api/_lib/catalog.ts` (`STRIPE_PRICE_ACADEMY_FLAGSHIP_10K`); remains configurable until Stripe Price ID is connected. |
| Beat preview audio streaming & VST license activation server | Store | `PARTIALLY IMPLEMENTED` | Marked honestly as "Preview audio upload pending" and "Activation pending" until media CDN and license-key backend exist. |
| Multi-tenant staff RBAC back-office | Operations | `BLOCKED` | Kept out of public site in Lukulu HQ; currently gated server-side via `STAFF_ADMIN_EMAILS`. |

---

## 4. Security & Anti-Fabrication Safeguards

1. **No Public PII Leaks**: `GET /api/applications` and `GET /api/account` reject unauthenticated callers with HTTP `401 AUTH_REQUIRED` and scope records strictly to the verified caller's email or verified staff admin allow-list.
2. **Server-Authoritative Checkout & Statuses**: Product prices are mapped exclusively via server-side Stripe Price IDs in `api/_lib/catalog.ts`. Application `enrolmentStatus`, `paymentStatus`, and `officialDocumentStatus` cannot be spoofed by client payloads.
3. **No Fabricated Student Proofs or Creative Assets**: No synthetic student IDs, official enrolment confirmation letters, audio preview streams, license keys, or distributor partnerships are generated.
