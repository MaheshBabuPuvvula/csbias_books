import { Router } from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { nanoid } from 'nanoid';
import { db } from '../db/store.js';
import { ah, HttpError, pick } from '../lib/http.js';
import { requireAdmin, publicUser } from '../lib/auth.js';
import { adjustStock } from './orders.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOAD_DIR = path.resolve(__dirname, '../../uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (_req, file, cb) => cb(null, `${Date.now()}-${nanoid(6)}${path.extname(file.originalname).toLowerCase() || '.jpg'}`),
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, /^image\/(png|jpe?g|webp|avif)$/.test(file.mimetype)),
});

const r = Router();
r.use(requireAdmin);

const slugify = (s) => String(s).toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
const LOW_STOCK = 10;

/* ---------------- Dashboard ---------------- */

r.get('/stats', ah(async (_req, res) => {
  const [orders, books, users, reviews, categories] = await Promise.all([
    db.orders.find(), db.books.find(), db.users.find({ role: 'customer' }), db.reviews.find(), db.categories.find(),
  ]);
  const paid = orders.filter((o) => !['cancelled', 'pending'].includes(o.status));
  const totalSales = paid.reduce((s, o) => s + o.total, 0);
  const days = 30;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const sales = Array.from({ length: days }, (_, i) => {
    const d = new Date(today.getTime() - (days - 1 - i) * 86400000);
    const key = d.toISOString().slice(0, 10);
    const dayOrders = paid.filter((o) => o.createdAt.slice(0, 10) === key);
    return { date: key, revenue: dayOrders.reduce((s, o) => s + o.total, 0), orders: dayOrders.length };
  });
  const byStatus = Object.entries(orders.reduce((m, o) => ((m[o.status] = (m[o.status] || 0) + 1), m), {})).map(([status, count]) => ({ status, count }));
  const catSales = categories.map((c) => ({
    name: c.name,
    revenue: paid.reduce((s, o) => s + o.items.filter((i) => books.find((b) => b.id === i.bookId)?.categoryId === c.id).reduce((t, i) => t + i.price * i.quantity, 0), 0),
  })).sort((a, b) => b.revenue - a.revenue);
  const sold = {};
  for (const o of paid) for (const i of o.items) sold[i.bookId] = (sold[i.bookId] || 0) + i.quantity;
  const topBooks = Object.entries(sold).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, qty]) => {
    const b = books.find((x) => x.id === id);
    return { id, title: b?.title ?? id, author: b?.author, qty, cover: b?.cover };
  });
  res.json({
    totalSales, totalOrders: orders.length, totalCustomers: users.length, totalBooks: books.length,
    avgOrderValue: paid.length ? Math.round(totalSales / paid.length) : 0,
    pendingReviews: reviews.filter((x) => x.status === 'pending').length,
    lowStock: books.filter((b) => b.stock <= LOW_STOCK).sort((a, b) => a.stock - b.stock).map((b) => pick(b, ['id', 'title', 'author', 'stock', 'cover', 'categoryId', 'isbn', 'publisher', 'price'])),
    sales, byStatus, catSales, topBooks,
    recentOrders: [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6),
  });
}));

/* ---------------- Books ---------------- */

const BOOK_FIELDS = ['title', 'subtitle', 'guidance', 'author', 'authorId', 'categoryId', 'price', 'discountPrice', 'isbn', 'publisher', 'language',
  'publishedAt', 'pages', 'format', 'formats', 'description', 'longDescription', 'stock', 'isBestseller', 'isFeatured', 'isNew', 'cover', 'sample', 'dimensions'];

function normaliseBook(body) {
  const b = pick(body, BOOK_FIELDS);
  for (const k of ['price', 'pages', 'stock']) if (b[k] !== undefined) b[k] = Number(b[k]) || 0;
  if (b.discountPrice === '' || b.discountPrice === undefined || b.discountPrice === null) b.discountPrice = body.discountPrice === undefined ? undefined : null;
  else b.discountPrice = Number(b.discountPrice);
  if (b.discountPrice === undefined) delete b.discountPrice;
  return b;
}

async function ensureAuthor(name) {
  const id = slugify(name);
  if (!(await db.authors.findById(id))) await db.authors.insert({ id, slug: id, name, bio: '' });
  return id;
}

r.get('/books', ah(async (_req, res) => {
  res.json((await db.books.find()).map(({ sample, ...b }) => b).sort((a, b) => a.title.localeCompare(b.title)));
}));

r.post('/books', ah(async (req, res) => {
  const b = normaliseBook(req.body);
  if (!b.title || !b.author || !b.categoryId || !b.price) throw new HttpError(400, 'Title, author, category and price are required.');
  let slug = slugify(b.title);
  if (await db.books.findById(slug)) slug = `${slug}-${nanoid(4).toLowerCase()}`;
  const book = await db.books.insert({
    id: slug, slug, subtitle: '', currency: 'INR', rating: 0, reviewCount: 0, popularity: 0, language: 'English', format: 'Paperback',
    formats: ['Paperback'], pages: 300, stock: 0, isBestseller: false, isFeatured: false, isNew: true, discountPrice: null,
    publishedAt: new Date().toISOString().slice(0, 10), isbn: '', publisher: '', longDescription: b.description ?? '',
    cover: { style: 'frame', palette: ['#1b1f3a', '#2a3163', '#d4af37', '#f4ead5'], image: null },
    dimensions: { width: 1.4, height: 2.1, thickness: 0.25 },
    sample: [
      { type: 'title', heading: b.title, text: b.author },
      { type: 'chapter', heading: 'Chapter One', text: b.description || 'Preview coming soon.' },
      { type: 'end', heading: 'End of Preview', text: `Continue reading ${b.title}.` },
    ],
    ...b,
    authorId: await ensureAuthor(b.author),
  });
  res.status(201).json(book);
}));

r.put('/books/:id', ah(async (req, res) => {
  const patch = normaliseBook(req.body);
  if (patch.author) patch.authorId = await ensureAuthor(patch.author);
  const book = await db.books.update(req.params.id, patch);
  if (!book) throw new HttpError(404, 'Book not found');
  res.json(book);
}));

r.delete('/books/:id', ah(async (req, res) => {
  if (!(await db.books.remove(req.params.id))) throw new HttpError(404, 'Book not found');
  await db.reviews.removeWhere({ bookId: req.params.id });
  res.json({ ok: true });
}));

r.post('/uploads/cover', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Please upload a PNG, JPG, WEBP or AVIF image under 5 MB.' });
  res.status(201).json({ url: `/uploads/${req.file.filename}` });
});

r.patch('/inventory', ah(async (req, res) => {
  const updates = req.body.updates ?? [];
  for (const u of updates) await db.books.update(String(u.id), { stock: Math.max(0, Number(u.stock) || 0) });
  res.json({ ok: true, count: updates.length });
}));

/* ---------------- Categories & authors ---------------- */

r.post('/categories', ah(async (req, res) => {
  const { name, description = '', color = '#7a2335' } = req.body;
  if (!name) throw new HttpError(400, 'Name is required.');
  const id = slugify(name);
  if (await db.categories.findById(id)) throw new HttpError(409, 'Category already exists.');
  res.status(201).json(await db.categories.insert({ id, slug: id, name, description, color, order: await db.categories.count() }));
}));
r.put('/categories/:id', ah(async (req, res) => {
  const c = await db.categories.update(req.params.id, pick(req.body, ['name', 'description', 'color', 'order']));
  if (!c) throw new HttpError(404, 'Category not found');
  res.json(c);
}));
r.delete('/categories/:id', ah(async (req, res) => {
  if (await db.books.count({ categoryId: req.params.id })) throw new HttpError(400, 'Move or delete the books in this category first.');
  await db.categories.remove(req.params.id);
  res.json({ ok: true });
}));

r.post('/authors', ah(async (req, res) => {
  if (!req.body.name) throw new HttpError(400, 'Name is required.');
  const id = slugify(req.body.name);
  if (await db.authors.findById(id)) throw new HttpError(409, 'Author already exists.');
  res.status(201).json(await db.authors.insert({ id, slug: id, name: req.body.name, bio: req.body.bio ?? '' }));
}));
r.put('/authors/:id', ah(async (req, res) => {
  const a = await db.authors.update(req.params.id, pick(req.body, ['name', 'bio']));
  if (!a) throw new HttpError(404, 'Author not found');
  if (req.body.name) for (const b of await db.books.find({ authorId: a.id })) await db.books.update(b.id, { author: a.name });
  res.json(a);
}));
r.delete('/authors/:id', ah(async (req, res) => {
  if (await db.books.count({ authorId: req.params.id })) throw new HttpError(400, 'This author still has books in the catalogue.');
  await db.authors.remove(req.params.id);
  res.json({ ok: true });
}));

/* ---------------- Orders ---------------- */

const STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];

r.get('/orders', ah(async (_req, res) => {
  res.json((await db.orders.find()).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
}));

r.put('/orders/:id', ah(async (req, res) => {
  const order = await db.orders.findById(req.params.id);
  if (!order) throw new HttpError(404, 'Order not found');
  const { status, trackingNumber } = req.body;
  const patch = {};
  if (trackingNumber !== undefined) patch.trackingNumber = trackingNumber;
  if (status && status !== order.status) {
    if (!STATUSES.includes(status)) throw new HttpError(400, 'Unknown status');
    if (status === 'cancelled' && order.status !== 'pending') await adjustStock(order.items, +1);
    patch.status = status;
    patch.history = [...order.history, { status, at: new Date().toISOString() }];
    if (status === 'delivered' && order.payment.method === 'cod') patch.payment = { ...order.payment, status: 'paid' };
  }
  res.json(await db.orders.update(order.id, patch));
}));

/* ---------------- Customers ---------------- */

r.get('/customers', ah(async (_req, res) => {
  const [users, orders] = await Promise.all([db.users.find(), db.orders.find()]);
  res.json(users.map((u) => {
    const mine = orders.filter((o) => o.userId === u.id);
    return { ...publicUser(u), orders: mine.length, spent: mine.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + o.total, 0) };
  }).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
}));

r.put('/customers/:id', ah(async (req, res) => {
  if (req.params.id === req.user.id && req.body.status === 'blocked') throw new HttpError(400, 'You cannot block your own account.');
  const u = await db.users.update(req.params.id, pick(req.body, ['status', 'role', 'name', 'phone']));
  if (!u) throw new HttpError(404, 'Customer not found');
  res.json(publicUser(u));
}));

/* ---------------- Discounts ---------------- */

r.get('/discounts', ah(async (_req, res) => res.json(await db.discounts.find())));
r.post('/discounts', ah(async (req, res) => {
  const code = String(req.body.code || '').trim().toUpperCase();
  if (!/^[A-Z0-9]{3,20}$/.test(code)) throw new HttpError(400, 'Codes must be 3–20 letters or numbers.');
  if (await db.discounts.findById(code)) throw new HttpError(409, 'Code already exists.');
  res.status(201).json(await db.discounts.insert({
    id: code, code, type: req.body.type || 'percent', value: Number(req.body.value) || 0, minOrder: Number(req.body.minOrder) || 0,
    active: req.body.active !== false, description: req.body.description || '', usageCount: 0, expiresAt: req.body.expiresAt || null,
  }));
}));
r.put('/discounts/:id', ah(async (req, res) => {
  const patch = pick(req.body, ['type', 'value', 'minOrder', 'active', 'description', 'expiresAt']);
  if (patch.value !== undefined) patch.value = Number(patch.value);
  if (patch.minOrder !== undefined) patch.minOrder = Number(patch.minOrder);
  const d = await db.discounts.update(req.params.id, patch);
  if (!d) throw new HttpError(404, 'Discount not found');
  res.json(d);
}));
r.delete('/discounts/:id', ah(async (req, res) => { await db.discounts.remove(req.params.id); res.json({ ok: true }); }));

/* ---------------- Reviews ---------------- */

async function recalcRating(bookId) {
  const approved = await db.reviews.find({ bookId, status: 'approved' });
  await db.books.update(bookId, {
    reviewCount: approved.length,
    rating: approved.length ? Math.round((approved.reduce((s, x) => s + x.rating, 0) / approved.length) * 10) / 10 : 0,
  });
}

r.get('/reviews', ah(async (_req, res) => {
  const [reviews, books] = await Promise.all([db.reviews.find(), db.books.find()]);
  res.json(reviews.map((x) => ({ ...x, bookTitle: books.find((b) => b.id === x.bookId)?.title ?? '—' })).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
}));
r.put('/reviews/:id', ah(async (req, res) => {
  const rv = await db.reviews.update(req.params.id, pick(req.body, ['status']));
  if (!rv) throw new HttpError(404, 'Review not found');
  await recalcRating(rv.bookId);
  res.json(rv);
}));
r.delete('/reviews/:id', ah(async (req, res) => {
  const rv = await db.reviews.findById(req.params.id);
  if (!rv) throw new HttpError(404, 'Review not found');
  await db.reviews.remove(rv.id);
  await recalcRating(rv.bookId);
  res.json({ ok: true });
}));

/* ---------------- Merchandising & settings ---------------- */

r.get('/settings', ah(async (_req, res) => res.json(await db.settings.findById('store'))));
r.put('/settings', ah(async (req, res) => {
  const patch = pick(req.body, ['bookOfTheDay', 'heroFeatured', 'shipping']);
  res.json(await db.settings.update('store', patch));
}));

r.get('/subscribers', ah(async (_req, res) => res.json(await db.subscribers.find())));

export default r;
