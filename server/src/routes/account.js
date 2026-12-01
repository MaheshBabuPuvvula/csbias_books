import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { nanoid } from 'nanoid';
import { db } from '../db/store.js';
import { ah, HttpError, pick } from '../lib/http.js';
import { requireAuth, signToken, publicUser } from '../lib/auth.js';
import { summary } from './catalog.js';

const r = Router();
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/* ---------------- Authentication ---------------- */

r.post('/auth/register', ah(async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (name.length < 2) throw new HttpError(400, 'Please enter your name.');
  if (!EMAIL.test(email)) throw new HttpError(400, 'Please enter a valid email address.');
  if (password.length < 6) throw new HttpError(400, 'Password must be at least 6 characters.');
  if (await db.users.findOne({ email })) throw new HttpError(409, 'An account with this email already exists.');
  const user = await db.users.insert({
    name, email, passwordHash: await bcrypt.hash(password, 10), role: 'customer',
    phone: String(req.body.phone || ''), addresses: [], status: 'active',
  });
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
}));

r.post('/auth/login', ah(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const user = await db.users.findOne({ email });
  if (!user || !(await bcrypt.compare(String(req.body.password || ''), user.passwordHash))) {
    throw new HttpError(401, 'Incorrect email or password.');
  }
  if (user.status === 'blocked') throw new HttpError(403, 'This account has been suspended. Please contact support.');
  res.json({ token: signToken(user), user: publicUser(user) });
}));

r.post('/auth/forgot', ah(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const user = await db.users.findOne({ email });
  const response = { ok: true, message: 'If an account exists for that email, a reset link has been sent.' };
  if (user) {
    const token = crypto.randomBytes(24).toString('hex');
    await db.resetTokens.removeWhere({ userId: user.id });
    await db.resetTokens.insert({ userId: user.id, tokenHash: crypto.createHash('sha256').update(token).digest('hex'), expiresAt: Date.now() + 3600_000 });
    const link = `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset-password?token=${token}`;
    // TODO(production): send `link` with your email provider (SES, SendGrid, Resend...).
    console.log(`[auth] password reset link for ${email}: ${link}`);
    if (process.env.NODE_ENV !== 'production') response.devResetLink = link;
  }
  res.json(response);
}));

r.post('/auth/reset', ah(async (req, res) => {
  const token = String(req.body.token || '');
  const password = String(req.body.password || '');
  if (password.length < 6) throw new HttpError(400, 'Password must be at least 6 characters.');
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const record = await db.resetTokens.findOne({ tokenHash });
  if (!record || record.expiresAt < Date.now()) throw new HttpError(400, 'This reset link is invalid or has expired.');
  const user = await db.users.update(record.userId, { passwordHash: await bcrypt.hash(password, 10) });
  await db.resetTokens.remove(record.id);
  res.json({ token: signToken(user), user: publicUser(user) });
}));

/* ---------------- Profile ---------------- */

r.get('/me', requireAuth, (req, res) => res.json(publicUser(req.user)));

r.put('/me', requireAuth, ah(async (req, res) => {
  const patch = pick(req.body, ['name', 'phone']);
  if (req.body.email && req.body.email !== req.user.email) {
    const email = String(req.body.email).trim().toLowerCase();
    if (!EMAIL.test(email)) throw new HttpError(400, 'Please enter a valid email address.');
    if (await db.users.findOne({ email })) throw new HttpError(409, 'That email is already in use.');
    patch.email = email;
  }
  res.json(publicUser(await db.users.update(req.user.id, patch)));
}));

r.put('/me/password', requireAuth, ah(async (req, res) => {
  if (!(await bcrypt.compare(String(req.body.currentPassword || ''), req.user.passwordHash))) throw new HttpError(400, 'Current password is incorrect.');
  if (String(req.body.newPassword || '').length < 6) throw new HttpError(400, 'New password must be at least 6 characters.');
  await db.users.update(req.user.id, { passwordHash: await bcrypt.hash(req.body.newPassword, 10) });
  res.json({ ok: true });
}));

/* ---------------- Saved addresses ---------------- */

const ADDRESS_FIELDS = ['label', 'fullName', 'phone', 'line1', 'line2', 'city', 'state', 'postalCode', 'country', 'isDefault'];

r.get('/me/addresses', requireAuth, (req, res) => res.json(req.user.addresses ?? []));

r.post('/me/addresses', requireAuth, ah(async (req, res) => {
  const addr = { id: nanoid(8), ...pick(req.body, ADDRESS_FIELDS) };
  let list = [...(req.user.addresses ?? [])];
  if (addr.isDefault || list.length === 0) { list = list.map((a) => ({ ...a, isDefault: false })); addr.isDefault = true; }
  list.push(addr);
  await db.users.update(req.user.id, { addresses: list });
  res.status(201).json(list);
}));

r.put('/me/addresses/:id', requireAuth, ah(async (req, res) => {
  let list = (req.user.addresses ?? []).map((a) => (a.id === req.params.id ? { ...a, ...pick(req.body, ADDRESS_FIELDS) } : a));
  if (req.body.isDefault) list = list.map((a) => ({ ...a, isDefault: a.id === req.params.id }));
  await db.users.update(req.user.id, { addresses: list });
  res.json(list);
}));

r.delete('/me/addresses/:id', requireAuth, ah(async (req, res) => {
  const list = (req.user.addresses ?? []).filter((a) => a.id !== req.params.id);
  if (list.length && !list.some((a) => a.isDefault)) list[0].isDefault = true;
  await db.users.update(req.user.id, { addresses: list });
  res.json(list);
}));

/* ---------------- Wishlist ---------------- */

async function wishlistOf(userId) {
  return (await db.wishlists.findById(userId)) ?? (await db.wishlists.insert({ id: userId, userId, bookIds: [] }));
}

r.get('/me/wishlist', requireAuth, ah(async (req, res) => {
  const w = await wishlistOf(req.user.id);
  const books = await db.books.find((b) => w.bookIds.includes(b.id));
  res.json({ bookIds: w.bookIds, books: books.map(summary) });
}));

r.put('/me/wishlist', requireAuth, ah(async (req, res) => {
  await wishlistOf(req.user.id);
  const bookIds = [...new Set((req.body.bookIds ?? []).map(String))].slice(0, 500);
  await db.wishlists.update(req.user.id, { bookIds });
  res.json({ bookIds });
}));

/* ---------------- Server-side cart (synced for signed-in customers) ---------------- */

r.get('/me/cart', requireAuth, ah(async (req, res) => {
  const cart = await db.carts.findById(req.user.id);
  res.json({ items: cart?.items ?? [] });
}));

r.put('/me/cart', requireAuth, ah(async (req, res) => {
  const items = (req.body.items ?? [])
    .map((i) => ({ bookId: String(i.bookId), quantity: Math.max(1, Math.min(99, Number(i.quantity) || 1)) }))
    .slice(0, 100);
  if (await db.carts.findById(req.user.id)) await db.carts.update(req.user.id, { items });
  else await db.carts.insert({ id: req.user.id, userId: req.user.id, items });
  res.json({ items });
}));

export default r;
