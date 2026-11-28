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
| `AUTH_SECRET` | yes | Session signing key (≥ 32 random chars) |
| `APP_URL` | yes | Public URL, used in password-reset links |
| `CLOUDINARY_CLOUD_NAME` / `_API_KEY` / `_API_SECRET` | no | Enables Cloudinary uploads. Without them, files go to `./uploads` and are served by `/api/media/*` |
| `RESEND_API_KEY`, `MAIL_FROM` | no | Sends password-reset emails. Without them, the link is printed to the server console (and shown on screen in development) |
| `PLATFORM_COMMISSION_RATE` | no | Marketplace commission on completed orders (default `0.05`) |

## Scripts

`dev`, `build`, `start`, `lint` (ESLint), `typecheck` (tsc), `seed`.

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
