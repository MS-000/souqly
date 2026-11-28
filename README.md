# Souqly

Social-commerce web app for the Algerian market: a vertical video/photo feed where every post can carry shoppable products, independent seller storefronts, a cart with one order per shop, cash on delivery to the 58 wilayas, direct messages between buyers and sellers, a seller dashboard, notifications and a development-mode wallet. Prices are in DZD and the interface is available in French and Arabic (right-to-left).

Inspired by the experience of OZZY DZ, written from scratch, with its own name and visual identity.

## Stack

- Next.js 15 (App Router) · React 19 · TypeScript (strict)
- Tailwind CSS 4 with in-house UI primitives (button, field, modal, menu, tabs, toast…) · lucide-react
- React Hook Form + Zod: the same schemas validate on the client and on the server
- MongoDB + Mongoose 8
- Auth: bcrypt password hashes plus a signed JWT session in an httpOnly cookie (jose), with server-side revocation through `tokenVersion`
- Uploads: Cloudinary (signed REST upload) when configured, otherwise local storage streamed with HTTP Range support
- i18n: typed FR/AR dictionaries in `src/i18n`, locale from a cookie or the browser's Accept-Language, RTL layout through logical CSS utilities

## Quick start

Requirements: Node 20+ and MongoDB 6+ reachable at `MONGODB_URI`.

```bash
cp .env.example .env.local      # then set AUTH_SECRET (≥ 32 chars)
npm install
npm run seed                    # resets the "souqly" database with demo data
npm run dev                     # http://localhost:3000
```

Production: `npm run build && npm start`.

Demo accounts (password `demo1234`):

| Role | Login |
|---|---|
| Customer (has orders, two message threads, a 20 000 DA mock balance, follows) | `demo@souqly.dz` |
| Seller "Dar El Moda" | `seller@souqly.dz` |
| Other sellers | `sneakers@souqly.dz`, `zahra@souqly.dz`, `techzone@souqly.dz`, `bijoux@souqly.dz`, `cafe@souqly.dz` |

## Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `MONGODB_URI` | yes | MongoDB connection string |
| `AUTH_SECRET` | recommended | Session signing key (≥ 32 random chars). If unset, a key is derived from `MONGODB_URI`; adding it later signs everyone out once |
| `APP_URL` | locally | Public URL, used in password-reset links. Detected automatically on Vercel |
| `BLOB_READ_WRITE_TOKEN` | on Vercel | Set automatically when a Vercel Blob store is connected; uploads then go straight from the browser to Blob |
| `CLOUDINARY_CLOUD_NAME` / `_API_KEY` / `_API_SECRET` | no | Alternative upload backend. Without Blob or Cloudinary, files go to `./uploads` (local only) |
| `RESEND_API_KEY`, `MAIL_FROM` | no | Sends password-reset emails. Without them, the link is printed to the server console (and shown on screen in development) |
| `ALLOW_DEMO_WALLET` | no | `true` keeps the wallet's "simulate confirmation" button on a deployed demo |
| `SEED_DEMO_DATA` | no | `true` makes the Vercel build load the demo data into an **empty** database |
| `PLATFORM_COMMISSION_RATE` | no | Marketplace commission on completed orders (default `0.05`) |

## Scripts

`dev`, `build`, `start`, `lint` (ESLint), `typecheck` (tsc), `seed`.

## Deploying to Vercel

1. **Database:** create a MongoDB Atlas cluster (directly, or from the Vercel project's *Storage* tab, which adds `MONGODB_URI` for you). Allow access from anywhere (`0.0.0.0/0`), since Vercel functions have no fixed IP.
2. **Project:** import the GitHub repository in Vercel. The framework (Next.js) is detected; no build settings are needed.
3. **Storage:** in the project's *Storage* tab, create a **Blob** store and connect it to the project (this adds `BLOB_READ_WRITE_TOKEN`).
4. **Variables:** `MONGODB_URI` and `BLOB_READ_WRITE_TOKEN` come from the integrations. Optionally add `AUTH_SECRET` (otherwise a key is derived from `MONGODB_URI`), `ALLOW_DEMO_WALLET=true`, and `SEED_DEMO_DATA=true` to load the demo data.
5. **Deploy.** The build script (`vercel-build`) first seeds the database when `SEED_DEMO_DATA=true` and the database has no users yet, then runs `next build`. Existing data is never touched. To reset a remote database from your machine instead:

   ```powershell
   $env:MONGODB_URI="<Atlas connection string>"; $env:SEED_ALLOW_REMOTE="true"; npm run seed
   ```

   A manual seed resets the target database; it refuses to touch a non-local database unless `SEED_ALLOW_REMOTE=true`.

Before sharing the site publicly, change or remove the demo accounts (their password is in this README).

## Project layout

```
src/
  app/
    (auth)/            login, register, forgot/reset password
    (main)/            feed, discover, search, market, products, shops, profiles,
                       posts, create, cart, checkout, orders, messages, notifications,
                       wallet, settings, seller onboarding, dashboard/*
    api/               REST route handlers (thin: auth + validation + service call)
  components/          ui/, layout/, feed/, social/, commerce/, orders/, seller/, wallet/, …
  hooks/               client hooks (form submit + server field errors, post actions)
  i18n/                dictionaries (fr, ar), translator + formatters, server/client access, locale config
  lib/                 db, env, auth (jwt, session), api helpers, validation, order state machine, storage, mail, rate limit, formatting
  models/              Mongoose schemas
  server/services/     business logic shared by pages and API routes
  types/               DTO types
scripts/seed.ts        demo data
```

See [REPORT.md](REPORT.md) for the implementation report: features, configuration, limitations and test results.
