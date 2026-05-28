# ♞ Chess Puzzle Trainer

> A full-stack chess puzzle trainer — pack-based lessons, real chess-engine puzzle validation, multiple-choice questions, PGN auto-import, subscription paywall, and an admin panel built so non-developers can add lessons without touching code.

**Live demo:** https://chess-puzzle-demo.vercel.app

![Stack: Next.js 14](https://img.shields.io/badge/Next.js-14-black?logo=next.js) ![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript) ![Tailwind](https://img.shields.io/badge/Tailwind-3-38bdf8?logo=tailwindcss) ![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Auth%20%2B%20RLS-3ecf8e?logo=supabase) ![Vercel](https://img.shields.io/badge/Vercel-deployed-black?logo=vercel)

## Highlights

- **Real chess engine validation** — `chess.js` + `react-chessboard` for legal-move enforcement and FEN handling. Every move-puzzle is verified at insert time.
- **Two puzzle modes** — drag-the-piece move puzzles AND multiple-choice "is this piece safe?" board-vision drills.
- **Database-driven premium gating** — the paywall is enforced at the Postgres **Row-Level Security** layer, not the application code. Non-subscribers literally cannot fetch gated rows even with a leaked anon key.
- **No-code content management** — admins create packs, edit puzzles, change prices, paste a YouTube ID, and upload PGN files all from a built-in panel. Adding a new subscription plan never touches the codebase.
- **PGN auto-import** — upload a `.pgn` file or paste game text; each game becomes a puzzle with FEN at the position before the final move and that move as the solution.
- **Wix-embeddable** — `frame-ancestors` CSP headers configured for iframe embed under a subdomain.
- **Analytics + CSV export** — most-missed puzzles, accuracy, average time, full attempt history exportable for offline analysis.
- **Stripe checkout & webhook** — fully scaffolded; flip-on by setting `STRIPE_SECRET_KEY` and pasting `price_…` IDs in admin (real code is in commented blocks ready to uncomment).

## Architecture

```
Next.js 14 (App Router, RSC + Server Actions)
   │
   ├── Server components query Supabase via @supabase/ssr (cookies → session)
   ├── Client island for chessboard (react-chessboard) + auth forms
   └── Route handlers for attempts logging / PGN import / CSV export
            │
Supabase (Postgres + Auth + RLS)
   ├── 8 tables: profiles, packs, puzzles, attempts, mistakes, plans, subscriptions
   ├── RLS policies enforce premium gating + per-user data isolation
   └── is_subscribed(uid) helper called from puzzle SELECT policy

Stripe (scaffolded, off by default)
   └── Webhook upserts subscriptions table → RLS picks up access automatically
```

## Repo layout

See [README continued below](#local-setup) for full setup + deploy instructions.

---

### Context

Originally built as a contract piece for a Lichess-style puzzle trainer destined for embedding in a Wix-hosted site. The original concept demo (single HTML file with hardcoded puzzles) is preserved in `_archive/concept-demo.html` for comparison.

---

## What's built

**Milestone 1 — Foundation, Auth & Wix Integration**
- Next.js + Supabase + Vercel-ready
- Email + password signup / log in / password reset
- Database schema (profiles, packs, puzzles, attempts, plans, subscriptions, mistakes) with Row-Level Security
- Iframe-friendly headers configured for Wix embed (`next.config.js` → `frame-ancestors`)

**Milestone 2 — Player, Admin, Payments**
- Pack browser with category + topic filters
- Puzzle player (chess.js + react-chessboard): move-based and multiple-choice, retry / show answer / explanations, timer, progress bar, free/premium gating with `preview_count`
- Pack-complete screen with stats + Review-Mistakes flow
- Per-puzzle attempts logging → most-missed / accuracy / avg time analytics
- Admin panel: full CRUD for packs, puzzles, plans
- PGN importer: paste or upload `.pgn` → puzzles auto-created (each game becomes one move-based puzzle from the position before the last main-line move)
- YouTube embed per pack
- Analytics + CSV export (`/api/admin/attempts.csv`)
- Subscription pricing page + Stripe Checkout / webhook **scaffolding** (left as stubs — flip on by setting `STRIPE_SECRET_KEY` and pasting `stripe_price_id` into each plan in the admin panel; both stub files contain the exact replacement code as comments)

---

## Local setup

1. Create a Supabase project at https://supabase.com.
2. In the Supabase SQL editor, run **both** files in order:
   - `supabase/migrations/0001_init.sql`
   - `supabase/migrations/0002_seed.sql`
3. Copy `.env.example` to `.env.local` and fill in the values from Supabase → Project Settings → API:
   ```
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   SUPABASE_SERVICE_ROLE_KEY=...
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ADMIN_EMAILS=robert@example.com   # comma-separated; these emails see /admin
   ```
4. Install + run:
   ```
   npm install
   npm run dev
   ```
5. Open http://localhost:3000.

---

## Deploying to Vercel

1. The project is already linked (see `.vercel/project.json`).
2. Add the env vars from `.env.local` to Vercel → Project → Settings → Environment Variables.
   - Set `NEXT_PUBLIC_SITE_URL` to the production URL (e.g. `https://training.yourdomain.com`).
3. Push to the connected git branch — Vercel builds + deploys automatically.

### GoDaddy subdomain → Vercel

1. In Vercel → Project → Settings → Domains, add `training.yourdomain.com`.
2. In GoDaddy DNS, add a `CNAME` record:
   - **Name:** `training`
   - **Value:** `cname.vercel-dns.com`
3. Wait for propagation; Vercel shows a green check when verified.

### Embed in Wix

1. In the Wix editor, add an `HTML iframe` element to the "Training" tab/page.
2. Set the iframe `src` to `https://training.yourdomain.com`.
3. The app already sends `Content-Security-Policy: frame-ancestors` allowing common Wix domains. If your Wix site is on a custom domain that gets blocked, edit `next.config.js` → `headers()` and add it to the allow-list.

---

## Supabase auth setup (one-time)

In Supabase → Authentication → URL Configuration:
- **Site URL:** `https://training.yourdomain.com`
- **Redirect URLs:** add both
  - `https://training.yourdomain.com/auth/callback`
  - `https://training.yourdomain.com/reset-password`

In Authentication → Providers → Email, enable "Confirm email" if you want signup confirmation emails.

---

## Admin panel

Any user whose email is in `ADMIN_EMAILS` sees an "Admin" link in the header and can access `/admin`.

- **/admin** — dashboard with totals
- **/admin/packs** — list, create, edit, delete packs
- **/admin/packs/[id]** — manage puzzles inside a pack, plus PGN importer
- **/admin/plans** — manage subscription plans (price, features, Stripe price ID)
- **/admin/analytics** — most-missed puzzles + CSV export

### Adding puzzles

Two ways:
1. **Manually** — `/admin/packs/[id]` → "Add a puzzle" form. Pick `move` or `mc`, paste FEN, set solution/options, save.
2. **PGN import** — same page, "Import puzzles from PGN" box. Paste PGN text or upload a `.pgn` file. Each game becomes one move-based puzzle: the FEN is the position **before the last main-line move**, and that move becomes the solution. For pre-set positions, include `[FEN "…"]` in the headers and a single move (e.g. `1. Ra8#`).

### Premium pack flow

A pack is gated when `is_free = false`. Use `preview_count` to let unsubscribed users play the first N puzzles before hitting the paywall (Row-Level Security enforces this — non-subscribers literally cannot fetch puzzles past the preview).

---

## Wiring up Stripe (when ready)

1. Create a Stripe account, then create a Product + Price for each plan in the Stripe dashboard.
2. In `/admin/plans/[id]`, paste each Stripe price ID into the plan.
3. Add to env vars (Vercel + local):
   ```
   STRIPE_SECRET_KEY=sk_live_…
   STRIPE_WEBHOOK_SECRET=whsec_…
   NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_…
   ```
4. `npm install stripe`
5. Open both files and uncomment the marked block — they already contain the exact code:
   - `src/app/api/checkout/route.ts` (Checkout Session creator)
   - `src/app/api/stripe-webhook/route.ts` (event handler)
6. In Stripe → Webhooks, add an endpoint `https://training.yourdomain.com/api/stripe-webhook` and subscribe to:
   - `checkout.session.completed`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_failed`

Once those steps are done, the pricing page → "Subscribe" → Stripe Checkout → webhook → `subscriptions` table flow goes live with no code changes anywhere else. Premium gating updates automatically (because RLS uses `is_subscribed(user_id)`).

---

## Project layout

```
src/
  app/
    (auth)/              login, signup, forgot-password, reset-password
    auth/callback/       Supabase email-link landing
    pack/[slug]/         Puzzle player route
    pricing/             Plans page (reads from DB)
    review/              "Review Mistakes" list
    account/             User account + sub status
    admin/               Admin panel (packs, plans, analytics)
    api/
      attempts/          Logs every solve attempt
      checkout/          Stripe Checkout (stub)
      stripe-webhook/    Stripe events (stub)
      admin/pgn-import/  PGN → puzzles
      admin/attempts.csv Analytics CSV download
  components/            UI components (PuzzlePlayer, Header, admin forms…)
  lib/
    supabase/            Server + browser + service-role clients
    auth.ts              getCurrentUser, requireAdmin, getActiveSubscription
    types.ts             Shared TS types
  middleware.ts          Refreshes Supabase auth cookies
supabase/
  migrations/            SQL — run these in Supabase SQL editor
```

---

## Development tips

- `npm run dev` — local dev server
- `npm run build` — production build
- `npm run typecheck` — TypeScript only
- Database changes: edit `supabase/migrations/0001_init.sql` (or add `0003_*.sql`) and run in the Supabase SQL editor. Update `src/lib/types.ts` to match.
- To make yourself an admin: easiest is to add your email to `ADMIN_EMAILS`. To make admin status persistent across env changes, run in SQL editor: `update profiles set is_admin = true where email = 'you@example.com';`
