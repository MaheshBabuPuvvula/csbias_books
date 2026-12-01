# CSB IAS Academy Books — the academy's UPSC bookstore

The official online bookstore for CSB IAS Academy (Hyderabad & Vijayawada): UPSC study materials, current affairs magazines, PSIR optional and Mission Ekalavya books. A full e-commerce bookstore with a WebGL hero, page-turning books, a virtual bookshelf,
real cart/checkout/auth flows, Razorpay-ready payments and an admin dashboard.

| Layer | Stack |
|---|---|
| Client | React 19 · TypeScript · Vite · Tailwind CSS v4 · Framer Motion · GSAP + ScrollTrigger · Lenis · Three.js · React Three Fiber · Drei · TanStack Query · Zustand · Lucide · Recharts |
| Server | Node.js · Express · JWT auth (bcrypt) · Multer uploads · JSON document store behind a repository layer |

## Quick start

```bash
npm install          # installs client + server (npm workspaces)
npm run dev          # API on :4000, storefront on http://localhost:5173
```

The database seeds itself on first run with the academy's 9 published subject books (Indian Polity, Governance in India, Indian History, History of Modern India, World & Indian Geography, Indian Economy, Environment, Science and Technology, Indian Society), using their real wrap-around cover scans from `server/uploads/academy/`. **Prices, page counts, ISBNs and publication dates are placeholders** — csbias.com doesn't list them; set them in Admin → Books. No reviews are seeded. The catalogue lives in `server/src/db/catalog-data.js`; brand details, branches and social links live in `client/src/lib/format.ts` (`BRAND`).
Reset it anytime with `npm run seed`.

**Demo accounts** (also one-click buttons on the sign-in page)

| Role | Email | Password |
|---|---|---|
| Admin | admin@csbiasbooks.com | admin123 |
| Customer | reader@csbiasbooks.com | reader123 |

Coupon codes to try: `WELCOME10`, `FREESHIP`, `ASPIRANT150` (orders ≥ ₹1,499).

**Typography:** Libre Caslon Text (headings and covers), Source Sans 3 (interface) and Source Serif 4 (reading pages). Change them in `client/index.html`, `client/src/index.css` (`--font-*`) and `client/src/lib/cover.ts`.

### Production

```bash
npm run build        # builds client/dist
npm start            # Express serves the API *and* the built storefront on $PORT
```

Copy `server/.env.example` to `server/.env` and set at least `JWT_SECRET` and `CLIENT_URL`.

## Features

**Storefront**
- Cinematic hero: floating WebGL books with real thickness, printed spines, clearcoat covers, pointer parallax, scroll-driven camera, gold dust particles. Click the centre book to watch it open, turn its pages and close.
- 3D book engine (`client/src/components/three/Book3D.tsx`): hinged hard covers, striped page block, bendable leaves that curl as they turn, spring-damped motion.
- Procedural cover art (`client/src/lib/cover.ts`): every cover, spine, back cover and preview page is painted on canvas — one source powers both CSS cards and WebGL textures, so there are no image downloads.
- Featured cards with cursor-tilt 3D books and cover shine, quick view, wishlist, add-to-cart.
- 12 category cards with fanned 3D book compositions; bestseller 3D coverflow (drag / arrows / keys); Book of the Day spotlight stage; scroll-scrubbed storytelling band; pinned horizontal New Arrivals; virtual bookshelf — click a spine to pull the book out and read it.
- Flipbook reader: opens from the cover, drag-to-turn pages with live shading, keyboard support, single-page mode on phones.
- Shop: search, category/author/price/rating filters, bestseller/new/discount toggles, 6 sort orders, grid/list views, pagination, mobile filter sheet — all URL-driven and shareable.
- Product page: interactive 3D book (drag to rotate, front/spine/back, open and turn pages), full metadata, quantity, buy now, wishlist, reviews with rating breakdown, related books.
- Cart drawer with persistent storage, free-delivery meter, animated empty state; synced to the server for signed-in customers.
- Checkout: contact, saved/new addresses, standard/express shipping, coupons, Razorpay or Cash on Delivery, order confirmation with tracking timeline.
- Accounts: register, login, forgot/reset password, profile, password change, order history (cancel), wishlist, saved addresses.

**Admin** (`/admin`): stats, 30-day revenue chart, orders by status, revenue by category, low-stock alerts, top sellers; CRUD for books (cover upload *or* built-in cover designer with live 3D preview), categories, authors, discounts; inventory bulk edit; order status & tracking; customers (block/unblock); review moderation; homepage merchandising (hero book, book of the day, featured/bestseller/new flags, shipping rates).

## Payments (Razorpay)

Without keys the server runs in **test mode**: checkout shows a simulated payment screen and the
server accepts a test signature. To go live, set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`:

1. `POST /api/orders` re-prices the cart server-side and creates a `pending` order.
2. `POST /api/payments/razorpay/order` creates the Razorpay order.
3. Razorpay Checkout opens in the browser.
4. `POST /api/payments/razorpay/verify` checks the HMAC signature, marks the order paid and decrements stock.
5. Optional: point a Razorpay webhook at `/api/payments/razorpay/webhook` (set `RAZORPAY_WEBHOOK_SECRET`) to confirm `payment.captured` events.

## Database

`server/src/db/store.js` exposes the same async repository API (`find`, `findById`, `insert`, `update`, `remove`, `count`)
for every collection: books, categories, authors, users, orders, carts, wishlists, reviews, discounts,
subscribers, reset tokens, settings. Data lives in `server/data/db.json`. Moving to PostgreSQL (Prisma/Drizzle) or MongoDB
means re-implementing `collection()` — routes don't change.

## Performance & accessibility

- 3D scenes and charts are lazy-loaded chunks; canvases pause when off-screen and drop resolution, particles and shadows on phones and low-core devices.
- `prefers-reduced-motion` disables smooth scrolling and most motion.
- Keyboard navigation for the reader, carousel, search (`Ctrl/⌘ + K`) and dialogs; skip link; labelled controls; visible focus rings.

## Before launch

- Send the password-reset link through an email provider (see the `TODO(production)` in `server/src/routes/account.js`).
- Replace the JSON store with a managed database for multi-instance hosting.
- Store uploaded covers in object storage (S3, Cloudinary…) instead of `server/uploads`.
- Set real prices, page counts, ISBNs and publication dates for the 9 books, and replace the sample preview passages with real pages from each book.
