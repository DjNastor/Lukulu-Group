# Lukulu Academy & Recordings

The public website, student workspace, and commerce front door for Lukulu Academy & Recordings: music-production courses, studio bookings, beat licences, design services, demo submissions, and Google Workspace tools (Drive & Gmail).

## Local development

Node.js 22+ is required.

```bash
npm install
npm run dev
```

`npm run dev` starts the Express server (`server.ts`) on `http://0.0.0.0:3000` with Vite middleware and all `/api/*` endpoints (`/api/health`, `/api/news`, `/api/enquiries`, `/api/checkout`, `/api/billing-portal`, `/api/stripe-webhook`).

## Stripe Checkout & Price IDs

Checkout sessions are created only by `api/checkout.ts`. All 20 catalog SKUs (3 memberships, 4 studio services, 5 design services, 8 beat licences) resolve server-side from `STRIPE_PRICE_*` environment variables in `api/_lib/catalog.ts`; the browser never supplies a trusted price.

Create `.env` from `.env.example` and configure your Supabase and Stripe keys plus `STRIPE_PRICE_*` Price IDs. Keep secret keys server-side only; never expose them through `VITE_` variables or commit them to Git.

## Database & Migrations

The PostgreSQL schema and Row-Level Security policies for `enquiries`, `student_profiles`, `stripe_customers`, `orders`, `memberships`, `entitlements`, `invoices`, `stripe_events`, and `label_news_items` are located in:

- `supabase/migrations/20260720020000_lar_commerce_foundation.sql`

## Google Workspace Integration (Drive & Gmail)

Student accounts in `/student` and `/student/login` support client-side Firebase Authentication (`firebase-applet-config.json`) with in-memory OAuth access token caching for:

- **Google Drive Studio Vault**: Browse stems, DAW project folders, and PDFs; upload mixdowns or create folders after explicit confirmation.
- **Gmail Studio Inbox**: Inspect studio/label email threads and send messages after explicit confirmation.
