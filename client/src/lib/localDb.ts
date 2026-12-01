/**
 * In-browser data layer for the static (Vercel) build.
 *
 * It implements the same operations the Express API provided — catalogue,
 * accounts, cart, orders, payments (test mode) and admin — but stores
 * everything in this browser's localStorage. Each visitor gets their own copy,
 * seeded from src/data/catalog.ts.
 *
 * The full-stack version with a real server and database is kept on the git
 * branch `backup/fullstack-express`.
 */
import type { Address, Book, Category, Discount, Order, OrderStatus, Review, StoreSettings, User, Author } from './types';
import {
  BOOKS, CATEGORIES, GUIDANCE, GUIDANCE_NOTE, PASSAGES, PLACEHOLDER, SAMPLE_FRAME, SETTINGS, WRAP, coverSrc,
} from '../data/catalog';

const DB_KEY = 'csbias.db';
const DB_VERSION = 3; // bump to reseed every visitor after changing src/data/catalog.ts

type StoredUser = User & { passwordHash: string };
interface Db {
  version: number;
  books: Book[];
  categories: Category[];
  authors: Author[];
  users: StoredUser[];
  orders: Order[];
  reviews: Review[];
  discounts: Discount[];
  wishlists: Record<string, string[]>;
  carts: Record<string, { bookId: string; quantity: number }[]>;
  subscribers: string[];
  resetTokens: { token: string; userId: string; expiresAt: number }[];
  settings: StoreSettings;
}

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

/* ---------------- helpers ---------------- */

const nowIso = () => new Date().toISOString();
const uid = (n = 10) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => (b % 36).toString(36)).join('');
const slugify = (s: string) => s.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const wait = (ms = 120) => new Promise((r) => setTimeout(r, ms));

async function hashPassword(password: string) {
  const data = new TextEncoder().encode(`csbias:${password}`);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

/* ---------------- seed ---------------- */

async function seed(): Promise<Db> {
  const rand = rng(42);
  const now = Date.now();
  const day = 86400000;
  const categories: Category[] = CATEGORIES.map(([slug, name, description, color], i) => ({ id: slug, slug, name, description, color, order: i }));

  const books: Book[] = BOOKS.map(([slug, title, subtitle, category, file, palette, flags, description], i) => {
    const p = PASSAGES[category];
    const catName = categories.find((c) => c.id === category)!.name;
    return {
      id: slug, slug, title, subtitle, guidance: GUIDANCE, author: 'CSB IAS Academy', authorId: 'csb-ias-academy', categoryId: category,
      price: PLACEHOLDER.price, discountPrice: PLACEHOLDER.discountPrice as number | null, currency: 'INR', rating: 0, reviewCount: 0,
      isbn: '', publisher: 'CSB IAS Academy', language: 'English', publishedAt: PLACEHOLDER.publishedAt, pages: PLACEHOLDER.pages,
      format: PLACEHOLDER.format, formats: [PLACEHOLDER.format], description,
      longDescription: `${description}\n\nPublished by CSB IAS Academy under the guidance of ${GUIDANCE}, ${GUIDANCE_NOTE}, this ${catName} book is written for aspirants preparing for the UPSC Civil Services and State Services examinations.`,
      stock: PLACEHOLDER.stock, isBestseller: flags.includes('B'), isFeatured: flags.includes('F'), isNew: flags.includes('N'),
      popularity: 1000 - i * 10 + (flags.includes('B') ? 500 : 0),
      dimensions: { width: 1.4, height: 2.1, thickness: 0.2 },
      cover: { style: 'frame', palette, image: null, wrap: { src: coverSrc(file), ...WRAP } },
      sample: [
        { type: 'title', heading: title, text: `Under the guidance of ${GUIDANCE}` },
        { type: 'dedication', heading: '', text: SAMPLE_FRAME.dedication },
        { type: 'contents', heading: 'Contents', text: SAMPLE_FRAME.contents },
        { type: 'chapter', heading: 'Chapter One', text: p[0] },
        { type: 'text', heading: '', text: p[1] },
        { type: 'text', heading: '', text: p[2] },
        { type: 'chapter', heading: 'Key Takeaways', text: `${p[0].split('. ')[0]}. ${p[2]}` },
        { type: 'end', heading: 'End of Preview', text: `Continue reading ${title} — order your copy from CSB IAS Academy today.` },
      ],
      createdAt: new Date(now - i * 1000).toISOString(),
    } as Book;
  });

  const [adminHash, demoHash] = await Promise.all([hashPassword('admin123'), hashPassword('reader123')]);
  const demoAddress: Address = {
    id: 'addr-home', label: 'Home', fullName: 'Demo Reader', phone: '9876543210', line1: '42 Ashok Nagar Main Road',
    line2: 'Ashok Nagar', city: 'Hyderabad', state: 'Telangana', postalCode: '500020', country: 'India', isDefault: true,
  };
  const users: StoredUser[] = [
    { id: 'u-admin', name: 'Store Admin', email: 'admin@csbiasbooks.com', passwordHash: adminHash, role: 'admin', phone: '', addresses: [], status: 'active', createdAt: new Date(now - 400 * day).toISOString() },
    { id: 'u-demo', name: 'Demo Reader', email: 'reader@csbiasbooks.com', passwordHash: demoHash, role: 'customer', phone: '9876543210', addresses: [demoAddress], status: 'active', createdAt: new Date(now - 120 * day).toISOString() },
  ];
  ['Aarav Shah', 'Diya Menon', 'Sai Teja K', 'Zara Khan', 'Kiran Reddy', 'Ishita Bose', 'Harsha M', 'Kiara Pillai', 'Vivaan Rao', 'Lakshmi P'].forEach((name, i) =>
    users.push({ id: `u-c${i}`, name, email: `${name.split(' ')[0].toLowerCase()}@example.com`, passwordHash: demoHash, role: 'customer', phone: `98${String(10000000 + i * 7919).slice(0, 8)}`, addresses: [], status: 'active', createdAt: new Date(now - Math.floor(rand() * 300) * day).toISOString() }));

  // Demo orders so the admin dashboard has something to show.
  const statuses: OrderStatus[] = ['delivered', 'delivered', 'delivered', 'shipped', 'processing', 'confirmed', 'cancelled'];
  const orders: Order[] = [];
  for (let i = 0; i < 60; i++) {
    const user = users[1 + Math.floor(rand() * (users.length - 1))];
    const items: Order['items'] = [];
    const count = 1 + Math.floor(rand() * 3);
    for (let k = 0; k < count; k++) {
      const b = books[Math.floor(rand() * books.length)];
      if (items.some((x) => x.bookId === b.id)) continue;
      items.push({ bookId: b.id, title: b.title, author: b.author, price: b.discountPrice ?? b.price, quantity: 1 + Math.floor(rand() * 2), cover: b.cover });
    }
    const subtotal = items.reduce((s, x) => s + x.price * x.quantity, 0);
    const shipping = subtotal >= 999 ? 0 : 79;
    const created = new Date(now - Math.floor(rand() * 45) * day - Math.floor(rand() * day)).toISOString();
    const status = statuses[Math.floor(rand() * statuses.length)];
    orders.push({
      id: `ORD-${10240 + i}`, userId: user.id, email: user.email, customer: { name: user.name, email: user.email, phone: user.phone || '9800000000' },
      shippingAddress: { ...demoAddress, fullName: user.name }, items, subtotal, discount: 0, shipping, total: subtotal + shipping, coupon: null,
      shippingMethod: shipping ? 'standard' : 'free',
      payment: { method: i % 4 === 0 ? 'cod' : 'razorpay', status: status === 'cancelled' ? 'refunded' : 'paid', provider: i % 4 === 0 ? 'cod' : 'razorpay' },
      status, history: [{ status, at: created }], createdAt: created,
    });
  }
  orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return {
    version: DB_VERSION,
    books, categories, users, orders, reviews: [],
    authors: [{ id: 'csb-ias-academy', slug: 'csb-ias-academy', name: 'CSB IAS Academy', bio: `Study materials prepared by CSB IAS Academy, Hyderabad & Vijayawada, under the guidance of ${GUIDANCE}, ${GUIDANCE_NOTE}.` }],
    discounts: [
      { id: 'WELCOME10', code: 'WELCOME10', type: 'percent', value: 10, minOrder: 0, active: true, description: '10% off your first order', usageCount: 18, expiresAt: null },
      { id: 'ASPIRANT150', code: 'ASPIRANT150', type: 'flat', value: 150, minOrder: 1499, active: true, description: '₹150 off orders above ₹1,499', usageCount: 7, expiresAt: null },
      { id: 'FREESHIP', code: 'FREESHIP', type: 'shipping', value: 0, minOrder: 0, active: true, description: 'Free standard shipping', usageCount: 31, expiresAt: null },
    ],
    wishlists: { 'u-demo': ['indian-economy', 'environment'] },
    carts: {}, subscribers: [], resetTokens: [],
    settings: { id: 'store', bookOfTheDay: SETTINGS.bookOfTheDay, heroFeatured: SETTINGS.heroFeatured, shipping: { freeThreshold: 999, standard: 79, express: 149 } },
  };
}

/* ---------------- storage ---------------- */

let cache: Db | null = null;
let loading: Promise<Db> | null = null;

export async function db(): Promise<Db> {
  if (cache) return cache;
  if (!loading) {
    loading = (async () => {
      try {
        const raw = localStorage.getItem(DB_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Db;
          if (parsed.version === DB_VERSION) return (cache = parsed);
        }
      } catch { /* corrupted or blocked storage: reseed */ }
      cache = await seed();
      persist();
      return cache;
    })();
  }
  return loading;
}

export function persist() {
  if (!cache) return;
  try { localStorage.setItem(DB_KEY, JSON.stringify(cache)); }
  catch { throw new HttpError(507, 'Browser storage is full. Try a smaller image, or clear site data.'); }
}

/** Wipes this browser's data and reseeds it (Admin → Merchandising → Reset demo data). */
export async function resetDb() {
  cache = await seed();
  persist();
}

export { hashPassword, uid, slugify, clone, EMAIL, wait, nowIso };
export type { Db, StoredUser };
