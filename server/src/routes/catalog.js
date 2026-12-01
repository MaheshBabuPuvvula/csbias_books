import { Router } from 'express';
import { db } from '../db/store.js';
import { ah, HttpError } from '../lib/http.js';
import { requireAuth, optionalAuth } from '../lib/auth.js';
import { couponDiscount, unitPrice } from '../lib/pricing.js';

const r = Router();

/** List payloads omit heavy fields; the detail endpoint returns everything. */
export const summary = ({ sample, longDescription, ...b }) => b;

async function getSettings() {
  return (await db.settings.findById('store')) ?? { shipping: {} };
}

r.get('/books', ah(async (req, res) => {
  const {
    q, category, author, minPrice, maxPrice, minRating, bestseller, isNew, discount, featured, format, language,
    sort = 'popularity', page = '1', limit = '24', ids,
  } = req.query;
  let books = await db.books.find();

  if (ids) {
    const set = new Set(String(ids).split(','));
    books = books.filter((b) => set.has(b.id));
  }
  if (q) {
    const needle = String(q).toLowerCase().trim();
    books = books.filter((b) => [b.title, b.author, b.isbn, b.publisher, b.categoryId].some((f) => f?.toLowerCase().includes(needle)));
  }
  const list = (v) => String(v).split(',').filter(Boolean);
  if (category) { const c = list(category); books = books.filter((b) => c.includes(b.categoryId)); }
  if (author) { const a = list(author); books = books.filter((b) => a.includes(b.authorId)); }
  if (format) books = books.filter((b) => b.format === format);
  if (language) books = books.filter((b) => b.language === language);
  if (minPrice) books = books.filter((b) => unitPrice(b) >= Number(minPrice));
  if (maxPrice) books = books.filter((b) => unitPrice(b) <= Number(maxPrice));
  if (minRating) books = books.filter((b) => b.rating >= Number(minRating));
  if (bestseller === 'true') books = books.filter((b) => b.isBestseller);
  if (isNew === 'true') books = books.filter((b) => b.isNew);
  if (featured === 'true') books = books.filter((b) => b.isFeatured);
  if (discount === 'true') books = books.filter((b) => b.discountPrice != null && b.discountPrice < b.price);

  const sorters = {
    popularity: (a, b) => b.popularity - a.popularity,
    'price-asc': (a, b) => unitPrice(a) - unitPrice(b),
    'price-desc': (a, b) => unitPrice(b) - unitPrice(a),
    newest: (a, b) => b.publishedAt.localeCompare(a.publishedAt),
    rating: (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount,
    title: (a, b) => a.title.localeCompare(b.title),
  };
  books.sort(sorters[sort] ?? sorters.popularity);

  const total = books.length;
  const lim = Math.min(Math.max(Number(limit) || 24, 1), 100);
  const pg = Math.max(Number(page) || 1, 1);
  res.json({ items: books.slice((pg - 1) * lim, pg * lim).map(summary), total, page: pg, pages: Math.ceil(total / lim) });
}));

r.get('/books/:slug', ah(async (req, res) => {
  const book = await db.books.findOne({ slug: req.params.slug }) ?? await db.books.findById(req.params.slug);
  if (!book) throw new HttpError(404, 'Book not found');
  const [category, authorDoc] = await Promise.all([db.categories.findById(book.categoryId), db.authors.findById(book.authorId)]);
  res.json({ ...book, category, authorBio: authorDoc?.bio ?? '' });
}));

r.get('/books/:slug/related', ah(async (req, res) => {
  const book = await db.books.findOne({ slug: req.params.slug });
  if (!book) throw new HttpError(404, 'Book not found');
  const all = await db.books.find((b) => b.id !== book.id);
  const scored = all
    .map((b) => ({ b, s: (b.categoryId === book.categoryId ? 10 : 0) + (b.authorId === book.authorId ? 6 : 0) + b.rating }))
    .sort((x, y) => y.s - x.s)
    .slice(0, 8)
    .map((x) => summary(x.b));
  res.json(scored);
}));

r.get('/books/:slug/reviews', ah(async (req, res) => {
  const book = await db.books.findOne({ slug: req.params.slug });
  if (!book) throw new HttpError(404, 'Book not found');
  const reviews = (await db.reviews.find({ bookId: book.id, status: 'approved' })).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json(reviews);
}));

r.post('/books/:slug/reviews', requireAuth, ah(async (req, res) => {
  const book = await db.books.findOne({ slug: req.params.slug });
  if (!book) throw new HttpError(404, 'Book not found');
  const rating = Math.round(Number(req.body.rating));
  const { title = '', body = '' } = req.body;
  if (!(rating >= 1 && rating <= 5)) throw new HttpError(400, 'Rating must be between 1 and 5.');
  if (body.trim().length < 10) throw new HttpError(400, 'Please write at least a sentence (10+ characters).');
  const purchased = (await db.orders.find({ userId: req.user.id })).some((o) => o.items.some((i) => i.bookId === book.id));
  const review = await db.reviews.insert({
    bookId: book.id, userId: req.user.id, name: req.user.name, rating, title: title.slice(0, 120), body: body.slice(0, 2000),
    status: 'approved', verified: purchased,
  });
  const approved = await db.reviews.find({ bookId: book.id, status: 'approved' });
  await db.books.update(book.id, {
    reviewCount: approved.length,
    rating: Math.round((approved.reduce((s, x) => s + x.rating, 0) / approved.length) * 10) / 10,
  });
  res.status(201).json(review);
}));

r.get('/categories', ah(async (_req, res) => {
  const [cats, books] = await Promise.all([db.categories.find(), db.books.find()]);
  res.json(cats.sort((a, b) => a.order - b.order).map((c) => ({
    ...c,
    count: books.filter((b) => b.categoryId === c.id).length,
    preview: books.filter((b) => b.categoryId === c.id).slice(0, 3).map(summary),
  })));
}));

r.get('/authors', ah(async (_req, res) => {
  const [authors, books] = await Promise.all([db.authors.find(), db.books.find()]);
  res.json(authors.map((a) => ({ ...a, count: books.filter((b) => b.authorId === a.id).length })).sort((a, b) => a.name.localeCompare(b.name)));
}));

r.get('/home', ah(async (_req, res) => {
  const [books, settings] = await Promise.all([db.books.find(), getSettings()]);
  const pop = [...books].sort((a, b) => b.popularity - a.popularity);
  const byId = (id) => books.find((b) => b.id === id);
  res.json({
    featured: books.filter((b) => b.isFeatured).slice(0, 8).map(summary),
    bestsellers: pop.filter((b) => b.isBestseller).slice(0, 12).map(summary),
    newArrivals: [...books].filter((b) => b.isNew).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, 10).map(summary),
    shelf: pop.slice(0, 30).map(summary),
    hero: [byId(settings.heroFeatured) ?? pop[0], ...pop.filter((b) => b.id !== settings.heroFeatured).slice(0, 6)].map(summary),
    bookOfTheDay: (() => {
      const b = byId(settings.bookOfTheDay) ?? pop[0];
      return { ...b, sample: b.sample };
    })(),
  });
}));

r.get('/settings/public', ah(async (_req, res) => {
  const s = await getSettings();
  res.json({ shipping: s.shipping });
}));

r.post('/discounts/validate', ah(async (req, res) => {
  const code = String(req.body.code || '').trim().toUpperCase();
  const subtotal = Number(req.body.subtotal) || 0;
  const coupon = await db.discounts.findOne({ code });
  if (!coupon || !coupon.active) throw new HttpError(404, 'That code is not valid.');
  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) throw new HttpError(400, 'This code has expired.');
  if (subtotal < (coupon.minOrder || 0)) throw new HttpError(400, `Add ₹${coupon.minOrder - subtotal} more to use this code.`);
  res.json({ ...coupon, amount: couponDiscount(coupon, subtotal) });
}));

r.post('/newsletter', optionalAuth, ah(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new HttpError(400, 'Please enter a valid email address.');
  const existing = await db.subscribers.findOne({ email });
  if (!existing) await db.subscribers.insert({ email, source: 'website' });
  res.json({ ok: true, already: Boolean(existing) });
}));

export default r;
