# CSB IAS Academy Books — static 3D bookstore

The online bookstore for **CSB IAS Academy** (Hyderabad & Vijayawada): the academy's nine
UPSC subject books with their real cover scans, a 3D hero book that opens and turns its pages,
a page-turning preview reader, shop, cart, checkout, customer accounts and an admin dashboard.

This branch (`main`) is a **static site** — no server or database — so it deploys to
**Vercel** (or any static host) as plain files.

| | |
|---|---|
| Stack | React 19 · TypeScript · Vite · Tailwind CSS v4 · Three.js / React Three Fiber / Drei · Framer Motion · GSAP · Lenis · TanStack Query · Zustand |
| Full-stack version | branch **`backup/fullstack-express`** — Express API, JSON database, JWT auth, real Razorpay order creation & signature checks |

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # outputs client/dist
npm run preview    # serve the built site
```

## Deploy to Vercel

Import the GitHub repo in Vercel — `vercel.json` already sets everything:

- Install command: `npm install`
- Build command: `npm run build`
- Output directory: `client/dist`
- SPA rewrites so deep links like `/book/indian-polity` work on refresh

No environment variables are needed.

## How data works in the static version

All data lives in **each visitor's browser** (`localStorage`), seeded from
`client/src/data/catalog.ts` (see `client/src/lib/localDb.ts` and `client/src/lib/api.ts`):

- The catalogue, prices and covers come from `catalog.ts`. **To change books or prices for everyone, edit that file and redeploy** (bump `DB_VERSION` in `localDb.ts` so returning visitors get the update).
- Accounts, orders, wishlist and cart are stored per browser — they are **not shared** between visitors or devices.
- The **admin dashboard is a per-browser demo**: edits made there only affect that browser. Demo logins are shown on the sign-in page (`admin@csbiasbooks.com` / `admin123`, `reader@csbiasbooks.com` / `reader123`).
- Payments use a **simulated Razorpay test screen** — no money is charged. Live payments need the server on `backup/fullstack-express` (orders must be created and verified server-side).
- Forgot-password shows the reset link on screen (there is no email service).

When the store needs real orders, shared accounts and live payments, deploy the
`backup/fullstack-express` branch (or add serverless functions) — `api.ts` keeps the same
function names, so only that file needs to switch back to `fetch()` calls.

## Catalogue

Indian Polity · Governance in India · Indian History · History of Modern India ·
World & Indian Geography · Indian Economy · Environment · Science and Technology · Indian Society —
"For Civil Services and State Services Examinations", under the guidance of Smt. Bala Latha Madam.

**Placeholders to replace:** price (₹499 each), page count, ISBN, publication date, and the
sample preview passages — csbias.com doesn't list these.

Cover scans: `client/public/covers/academy/` (back | spine | front in one image; band positions in `WRAP`).

## Typography

Libre Caslon Text (headings, covers) · Source Sans 3 (interface) · Source Serif 4 (reading pages).
