# Implementation report — Souqly

## 0. Research and assumptions

- **What could be checked:** `ozzydz.com` redirects to a client-rendered web app. Opening it in a browser showed the onboarding, then a full-screen vertical feed with "Pour vous / Abonnements" tabs, a right-hand action rail (live, shop, follow, like, comment, save, share, mute), a "Découvrir" product bar on posts, and a bottom navigation. A separate shop area lists categories, suggested shops, trending products with discount badges and DZD prices, plus cart, favourites and orders. The interface is French with Arabic content, on a dark theme.
- **What could not be checked:** the native mobile app, signed-in screens, live streaming, messaging and real business rules (commission, payouts, couriers). Everything in those areas is an assumption based on common Algerian e-commerce practice: cash on delivery, home vs. point-relais ("stop desk") delivery, per-shop delivery fees, 58 wilayas, CCP/BaridiMob/Edahabia/CIB.
- **Branding:** none of OZZY's name, logo, assets or code is used. The product is called **Souqly** and has its own logo and green accent.

## 1. Completed features

**Authentication and accounts**
- Sign-up as a customer or a seller (a seller is sent to shop creation), sign-in by e-mail or username, sign-out.
- Forgot password with a single-use token that expires after 30 minutes and is stored hashed. Reset logs out every other session.
- Profile editing (avatar upload, name, @username, bio, phone, wilaya) and password change, which revokes other sessions.
- Role-based access: customer, seller and admin roles are enforced on the server for every API route and page. Middleware only gates whether someone is signed in.

**Social**
- "Pour toi" feed ranked by engagement and decayed by age, with a boost for followed accounts. "Abonnements" feed shows followed accounts only.
- Vertical scroll-snap with infinite loading. Videos autoplay when 60% visible, with a global mute, tap to pause and double-tap to like. Image posts are carousels.
- Likes, saves, shares (Web Share API or copy link), view counting (rate-limited), follow/unfollow, and comments with one level of replies. Comment authors and post authors can delete comments. Every interaction is persisted.
- Post creation: upload one video or up to 10 photos, caption with clickable #hashtags, tag up to 5 products. Posts can be deleted.
- Profiles with Publications, J'aime and Enregistrés tabs (the last one private to the owner) and follower/following lists.
- Notifications for follows, likes, comments, replies, new orders, order updates, reviews and wallet events. Unread badge, mark one or all as read, and filters.

**Direct messages**
- One-to-one conversations, one thread per pair of users, enforced by a unique key. Opening a conversation from anywhere reuses the existing thread.
- Entry points: "Message" on profiles and storefronts, "Poser une question au vendeur" on product pages (attaches the product as a card in the first message), "Écrire au vendeur" on the customer's order page and "Écrire au client" on the seller's order page.
- Inbox sorted by latest message, showing a preview ("Vous : …" for your own), time and an unread count per thread. A "Messages" badge in the sidebar and a dot in the mobile header show the total unread.
- Chat thread: bubbles grouped by sender, day separators, shared-product cards, "Vu" read receipt on your last message, loading of older messages that keeps your scroll position, Enter to send, Shift+Enter for a new line, auto-growing input.
- Near-real-time delivery by polling: the open thread checks every 4 seconds, the inbox every 8 seconds, and both pause while the tab is hidden. Messages are marked read when the thread is open.
- Only the two participants can read or post in a thread (404 for anyone else). Users cannot message themselves. Empty messages are rejected and sending is rate-limited (40 per minute).
- On mobile the inbox and the thread are separate screens with a back button. On desktop they sit side by side.
- New messages do not create notifications, to avoid flooding; the unread badges cover them.

**Languages: French and Arabic (RTL)**
- A language switcher (sidebar, sign-in pages, Settings) stores the choice in a cookie. Without a cookie, the browser's language is used, so Arabic-language browsers get Arabic automatically.
- In Arabic the whole interface mirrors: `<html dir="rtl">`, layout written with logical start/end utilities, directional icons flipped. Text uses IBM Plex Sans Arabic, with Manrope kept for Latin.
- Every UI string comes from typed dictionaries (`src/i18n/dictionaries/fr.ts`, `ar.ts`). A missing or misspelled key fails the TypeScript build.
- Server error messages, form validation messages and the password-reset e-mail are translated into the requester's language. Validation schemas carry keys, so client and server show the same wording.
- Notifications are stored as a key plus parameters and rendered in the reader's language.
- Categories and the 58 wilayas have Arabic names; categories are searchable in Arabic.
- Prices, dates and "time ago" follow the locale (`ar-DZ` with Western digits, "د.ج").
- User and shop content (titles, captions, messages) stays in its original language; such text uses `dir="auto"` so mixed French/Arabic displays correctly.

**Discovery**
- Discover page: hashtags, categories, trending shops, best sellers, deals, popular posts and recommended accounts.
- Search across products, shops, accounts and posts, with live suggestions (products, shops, users, categories, hashtags), keyboard navigation and recent searches.
- Market: category chips, sort (newest, best-selling, top-rated, price ascending/descending), price range and pagination. All filters are kept in the URL, so result pages can be shared.

**Commerce**
- Product page: image and video gallery, price with discount, variants (for example size and colour), stock state, add to cart, "Commander" (buy now), delivery fees, a seller card with follow, description, tags, posts featuring the product, reviews and related products.
- Storefront: cover, logo, stats, follow, call and WhatsApp buttons, delivery fees, and Products/Videos/Reviews tabs.
- Cart: grouped by shop, quantity stepper capped at stock, remove, unavailable-item warnings, and estimated delivery.
- Checkout: home delivery or point relais, wilaya/commune/address, Algerian mobile number validation, cash on delivery or development-mode wallet. One order is created per shop.
- Stock is reserved with atomic conditional updates and rolled back on failure.

**Order lifecycle**
- A server-side state machine (`src/lib/order-status.ts`) controls every step:
  - The seller confirms or rejects a pending order; the customer can cancel it.
  - Confirmed orders are shipped by the seller (or cancelled by the seller).
  - The seller marks shipped orders as delivered.
  - The customer then confirms receipt (completed) or requests a return.
  - On a return request, the seller accepts the return or closes the order as completed.
- Any other transition, or one by the wrong party, is rejected with HTTP 409. Concurrent updates are guarded by a status-conditional write.
- Side effects:
  - Rejected, cancelled and returned orders put stock back and refund wallet payments.
  - Completed orders update sales counters and credit the seller's wallet (minus commission) for wallet-paid orders.
  - Every step notifies the other party and is added to the order's timeline.
- Reviews are allowed once per product, only after a completed order. Product and shop ratings are recalculated.

**Seller dashboard**
- Overview: revenue (gross and net), orders, units sold, revenue still in progress, products, followers, rating, content views and likes, a 14-day sales chart, orders by status, recent orders, best sellers and a low-stock alert.
- Products: list with filters, search, create, edit, delete (also removed from carts and posts), images, video, variants, stock, price and crossed-out price, category, status, tags.
- Orders: filter by status, detail page with customer and shipping info, and only the actions allowed at that step.
- Content: your posts with totals, and a link to create a post.
- Shop settings: identity, logo, cover, contact, wilaya, and delivery prices (home, point relais, free-delivery threshold).

**Wallet (development mode, clearly labelled)**
- Balance in DZD, held amount, and transaction history (every entry tagged "Fictive").
- Top-up creates a pending mock transaction. "Simuler la confirmation" stands in for the payment provider's callback and is disabled in production.
- Withdrawal requests reserve the amount and store only a masked account number. They can be cancelled.
- Wallet payment at checkout, with refunds. Sellers also see an earnings overview.

**Design**
- Dark design system with tokens in `globals.css` and in-house primitives.
- Desktop: fixed sidebar (icon-only rail at tablet width), feed with a right-hand column. Mobile: bottom navigation, full-screen feed and a compact header.
- Loading skeletons, empty states, error boundary, 404 page and toasts.

## 2. Features that need external configuration

| Feature | Without configuration | To enable |
|---|---|---|
| Media storage/CDN | Files are stored in `./uploads` and streamed by `/api/media/*`, which supports Range requests | Set `CLOUDINARY_*` variables |
| Password-reset e-mails | Link is printed to the server log (and shown on screen in development) | Set `RESEND_API_KEY` and `MAIL_FROM` |
| Real payments and payouts | Development-mode wallet only; no money moves | Integrate a licensed provider (e.g. SATIM/CIB/Edahabia gateway, BaridiMob) in `src/server/services/wallet.service.ts`: replace `createTopup`/`confirmMockTopup` with provider checkout plus a verified webhook, and `requestWithdrawal` with a payout API |
| Courier tracking | The seller sets "shipped" and "delivered" by hand | Courier API (e.g. Yalidine, ZR Express) feeding `transitionOrder` |
| Seed media | Unsplash images and Cloudinary's public demo videos | Replace with your own media |

## 3. Not implemented

- Live shopping (the reference app has a "Direct" mode).
- Messaging extras: images in messages, group chats, blocking/reporting users, typing indicators.
- Machine translation of user content (product titles, captions and messages stay in the language they were written in).
- Admin back-office: the `admin` role exists and can delete any post, but there is no moderation UI.
- Push notifications. In-app notifications refresh every 60 seconds and on navigation.
- Product favourites/wishlist (saved posts exist; saved products do not).
- Video transcoding or compression on local storage (Cloudinary does this when enabled).

## 4. Known limitations

- **Multi-document atomicity:** checkout and order transitions use conditional atomic updates with rollback rather than MongoDB transactions, so they also work on a standalone local `mongod`. On a replica set, wrapping them in sessions would make them fully transactional.
- **Rate limiting** is in memory, per process. Use Redis or similar when running more than one instance.
- **Search** uses escaped, case-insensitive regex matching (good for partial words at this scale). For large catalogues, move to Atlas Search, Meilisearch or similar. Text indexes are already defined.
- **Feed ranking** scores the whole posts collection per request. Add a time window or a precomputed score once there are many posts.
- **Seed counters** (followers, likes) are inflated so the demo looks realistic. Real interactions keep them consistent from then on.
- **Next.js version:** 15.5 was chosen over 16 for stability, and `middleware.ts` uses the 15.x convention.
- **No automated test suite;** verification was done manually and through the API (see below).
- Locally stored uploads are not cleaned up when a post or product that used them is deleted.
- **Translations** were written by hand and should be reviewed by a native Arabic speaker before launch. Seed content (products, captions) is French only.
- **Messaging uses polling,** not WebSockets: messages arrive within about 4 seconds and each open thread makes one small request every 4 seconds. For real push, add a WebSocket or SSE service (e.g. Socket.IO, Pusher, Ably) and keep the same REST endpoints for history.

## 5. Testing results

Run on 28 Nov 2026 against local MongoDB, in both development and production (`next build` + `next start`).

- `tsc --noEmit`: 0 errors. `eslint`: 0 warnings or errors. `next build`: succeeds with 0 warnings. 32 pages and 45 API route handlers. Re-checked after the Arabic/RTL work: all three pass.
- Seed: 11 users, 6 shops, 28 products, 18 posts, 32 orders, 2 conversations for the demo customer (each with an unread seller reply), reviews, follows, likes and comments.
- **Direct messages, in the browser:** inbox shows both threads with unread counts and a sidebar badge of 2. Opening a thread marks it read (badge 2 → 1). Typing and pressing Enter sends a message and moves the thread to the top. A reply sent by the seller from another session appeared in the open thread through polling within one cycle. "Poser une question au vendeur" on a product page reused the existing thread and attached the product card. Checked at 1280 px and 375 px (a column overflow on mobile was found and fixed).
- **Arabic / RTL, in the browser (dev and production):** Accept-Language `ar` serves `lang="ar" dir="rtl"` with Arabic titles; the language cookie overrides the browser preference. Checked mirrored layouts at 1280 px and 375 px for the feed, market, product page, notifications (rendered from keys), wallet, inbox and chat, seller dashboard and seller orders. In Arabic: the variant prompt, checkout field errors, cart errors, wallet limits ("الحد الأقصى 500 000 د.ج"), login errors, search suggestions, category and wilaya names. Two right-to-left truncation glitches on French text (inbox preview, feed product chip) were found and fixed.
- **Messaging rules, through the API:** a non-participant gets 404 when reading or posting in a thread; messaging yourself returns 400; an unknown user returns 404; a blank message returns 400.
- **Auth:** sign-in, wrong password (401), sign-up, duplicate e-mail/username (409 with per-field messages), sign-out, forgot password (same answer for unknown e-mails), reset with token (weak password rejected, token single-use), session created after reset.
- **Permissions:** a customer gets 403 on seller stats and product creation, 403 on another user's saved posts, and 409 for disallowed order transitions (shipping or confirming their own order). A new account gets 403 on seller routes before creating a shop and 200 after. A second shop is refused.
- **Commerce, in the browser:** product page, variant required ("Choisissez pointure"), add to cart with toast and cart badge, checkout validation (phone, commune, address for home delivery), order placed, stock reserved (7 → 5), cart cleared.
- **Order lifecycle, in the browser:** the seller confirms, ships and marks delivered; the customer confirms receipt; the timeline is correct at each step. Review submitted from the "Noter" link; a duplicate review is refused.
- **Wallet:** top-up created, mock confirmation credits the balance, a second confirmation is refused, amounts under 500 DA rejected, withdrawal reserves the amount and masks the account number, an over-balance withdrawal is refused. A wallet-paid order debits 8 250 DA; when the seller rejects it, the full amount is refunded and stock restored (3 → 1 → 3).
- **Uploads:** a valid PNG is stored and served (Range request returns 206). A spoofed file (wrong magic bytes) is rejected with 415. Path traversal on `/api/media` returns 404.
- **Seller:** dashboard KPIs and chart reflect the new order; product created with an uploaded image (a crossed-out price below the price is rejected); product edited through the form (price and stock updated in the list).
- **Social, in the browser:** like, save and follow on a post detail page persisted; comment posted and counters updated. The seller then received notifications for the new order, comment, follow, like and review.
- **Responsive:** desktop (1280 px) and mobile (375 px) checked for the feed, market, discover, product, checkout, order and dashboard pages.
- Console: no runtime errors in production. One dev-only quirk: React streaming can leave a hidden copy of a page segment in the DOM in development. It is not visible and does not occur in production.

## 6. Running the application

```bash
cp .env.example .env.local     # set AUTH_SECRET; MONGODB_URI defaults to local MongoDB
npm install
npm run seed
npm run dev                    # or: npm run build && npm start
```

Sign in with `demo@souqly.dz` (customer) or `seller@souqly.dz` (seller), both with password `demo1234`.
