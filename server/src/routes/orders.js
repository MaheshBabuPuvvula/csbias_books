import { Router } from 'express';
import crypto from 'node:crypto';
import { db } from '../db/store.js';
import { ah, HttpError } from '../lib/http.js';
import { optionalAuth, requireAuth } from '../lib/auth.js';
import { computeTotals, unitPrice } from '../lib/pricing.js';

const r = Router();

const RZP_KEY_ID = () => process.env.RAZORPAY_KEY_ID || '';
const RZP_SECRET = () => process.env.RAZORPAY_KEY_SECRET || '';
const razorpayEnabled = () => Boolean(RZP_KEY_ID() && RZP_SECRET());

const REQUIRED_ADDRESS = ['fullName', 'phone', 'line1', 'city', 'state', 'postalCode', 'country'];

export async function adjustStock(items, direction) {
  for (const item of items) {
    const book = await db.books.findById(item.bookId);
    if (book) await db.books.update(book.id, {
      stock: Math.max(0, book.stock + direction * item.quantity),
      popularity: book.popularity + (direction < 0 ? item.quantity * 5 : 0),
    });
  }
}

async function confirmOrder(order, payment) {
  await adjustStock(order.items, -1);
  if (order.coupon) {
    const c = await db.discounts.findOne({ code: order.coupon });
    if (c) await db.discounts.update(c.id, { usageCount: (c.usageCount || 0) + 1 });
  }
  if (order.userId) {
    const cart = await db.carts.findById(order.userId);
    if (cart) await db.carts.update(order.userId, { items: [] });
  }
  return db.orders.update(order.id, {
    status: 'confirmed',
    payment: { ...order.payment, ...payment },
    history: [...order.history, { status: 'confirmed', at: new Date().toISOString() }],
  });
}

/** Create an order. Prices, discounts and stock are always re-validated server-side. */
r.post('/orders', optionalAuth, ah(async (req, res) => {
  const { items = [], customer = {}, shippingAddress = {}, shippingMethod = 'standard', couponCode, paymentMethod = 'razorpay', notes = '' } = req.body;
  if (!Array.isArray(items) || items.length === 0) throw new HttpError(400, 'Your cart is empty.');
  if (!customer.name || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(customer.email || '')) throw new HttpError(400, 'Please provide your name and a valid email.');
  if (!/^[0-9+\-\s]{7,15}$/.test(customer.phone || '')) throw new HttpError(400, 'Please provide a valid phone number.');
  const missing = REQUIRED_ADDRESS.filter((k) => !String(shippingAddress[k] || '').trim());
  if (missing.length) throw new HttpError(400, `Shipping address is incomplete (${missing.join(', ')}).`);
  if (!['razorpay', 'cod'].includes(paymentMethod)) throw new HttpError(400, 'Unsupported payment method.');
  if (!['standard', 'express'].includes(shippingMethod)) throw new HttpError(400, 'Unsupported shipping method.');

  const lines = [];
  for (const i of items) {
    const book = await db.books.findById(String(i.bookId));
    const quantity = Math.max(1, Math.min(99, Number(i.quantity) || 1));
    if (!book) throw new HttpError(400, 'One of the books in your cart is no longer available.');
    if (book.stock < quantity) throw new HttpError(409, `Only ${book.stock} copies of “${book.title}” are left in stock.`);
    lines.push({ book, quantity });
  }
  const coupon = couponCode ? await db.discounts.findOne({ code: String(couponCode).toUpperCase() }) : null;
  const settings = await db.settings.findById('store');
  const totals = computeTotals({ lines, coupon, method: shippingMethod, config: settings?.shipping });

  const id = `ORD-${Date.now().toString(36).toUpperCase()}${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  const order = await db.orders.insert({
    id,
    userId: req.user?.id ?? null,
    email: customer.email.toLowerCase(),
    customer: { name: customer.name, email: customer.email.toLowerCase(), phone: customer.phone },
    shippingAddress,
    items: lines.map(({ book, quantity }) => ({ bookId: book.id, title: book.title, author: book.author, price: unitPrice(book), mrp: book.price, quantity, cover: book.cover })),
    ...totals,
    coupon: totals.discount > 0 || coupon?.type === 'shipping' ? coupon?.code ?? null : null,
    shippingMethod,
    notes: String(notes).slice(0, 500),
    payment: { method: paymentMethod, status: paymentMethod === 'cod' ? 'pending' : 'awaiting', provider: paymentMethod },
    status: 'pending',
    history: [{ status: 'pending', at: new Date().toISOString() }],
  });

  if (req.user && shippingAddress.save) {
    const exists = (req.user.addresses ?? []).some((a) => a.line1 === shippingAddress.line1 && a.postalCode === shippingAddress.postalCode);
    if (!exists) {
      const { save, ...addr } = shippingAddress;
      const list = [...(req.user.addresses ?? []), { ...addr, id: crypto.randomBytes(4).toString('hex'), label: addr.label || 'Saved', isDefault: !(req.user.addresses ?? []).length }];
      await db.users.update(req.user.id, { addresses: list });
    }
  }

  if (paymentMethod === 'cod') return res.status(201).json(await confirmOrder(order, { status: 'pending' }));
  res.status(201).json(order);
}));

r.get('/me/orders', requireAuth, ah(async (req, res) => {
  const orders = await db.orders.find((o) => o.userId === req.user.id || o.email === req.user.email);
  res.json(orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
}));

r.get('/orders/:id', optionalAuth, ah(async (req, res) => {
  const order = await db.orders.findById(req.params.id);
  const email = String(req.query.email || '').toLowerCase();
  const allowed = order && (req.user?.role === 'admin' || (req.user && order.userId === req.user.id) || (email && order.email === email));
  if (!allowed) throw new HttpError(404, 'Order not found.');
  res.json(order);
}));

r.post('/orders/:id/cancel', requireAuth, ah(async (req, res) => {
  const order = await db.orders.findById(req.params.id);
  if (!order || order.userId !== req.user.id) throw new HttpError(404, 'Order not found.');
  if (!['pending', 'confirmed', 'processing'].includes(order.status)) throw new HttpError(400, 'This order can no longer be cancelled.');
  if (order.status !== 'pending') await adjustStock(order.items, +1);
  res.json(await db.orders.update(order.id, {
    status: 'cancelled',
    payment: { ...order.payment, status: order.payment.status === 'paid' ? 'refund_initiated' : order.payment.status },
    history: [...order.history, { status: 'cancelled', at: new Date().toISOString() }],
  }));
}));

/* ---------------- Payments (Razorpay-ready) ----------------
 * With RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET set, real Razorpay orders are
 * created and signatures verified. Without keys the API runs in "test mode":
 * the client simulates the checkout and the server accepts a mock signature.
 */

r.get('/payments/config', (_req, res) => {
  res.json({ provider: 'razorpay', enabled: razorpayEnabled(), keyId: RZP_KEY_ID() || null, mode: razorpayEnabled() ? 'live' : 'test' });
});

r.post('/payments/razorpay/order', optionalAuth, ah(async (req, res) => {
  const order = await db.orders.findById(String(req.body.orderId));
  if (!order || order.status !== 'pending') throw new HttpError(400, 'Order is not awaiting payment.');
  const amount = Math.round(order.total * 100);

  if (!razorpayEnabled()) {
    const rzpOrderId = `order_test_${crypto.randomBytes(6).toString('hex')}`;
    await db.orders.update(order.id, { payment: { ...order.payment, razorpayOrderId: rzpOrderId } });
    return res.json({ mode: 'test', razorpayOrderId: rzpOrderId, amount, currency: 'INR', keyId: null });
  }

  const resp = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Basic ' + Buffer.from(`${RZP_KEY_ID()}:${RZP_SECRET()}`).toString('base64') },
    body: JSON.stringify({ amount, currency: 'INR', receipt: order.id, notes: { orderId: order.id } }),
  });
  const data = await resp.json();
  if (!resp.ok) throw new HttpError(502, data?.error?.description || 'Could not start payment.');
  await db.orders.update(order.id, { payment: { ...order.payment, razorpayOrderId: data.id } });
  res.json({ mode: 'live', razorpayOrderId: data.id, amount, currency: 'INR', keyId: RZP_KEY_ID() });
}));

r.post('/payments/razorpay/verify', optionalAuth, ah(async (req, res) => {
  const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  const order = await db.orders.findById(String(orderId));
  if (!order) throw new HttpError(404, 'Order not found.');
  if (order.status !== 'pending') return res.json(order);
  if (order.payment.razorpayOrderId !== razorpay_order_id) throw new HttpError(400, 'Payment does not match this order.');

  if (razorpayEnabled()) {
    const expected = crypto.createHmac('sha256', RZP_SECRET()).update(`${razorpay_order_id}|${razorpay_payment_id}`).digest('hex');
    const ok = expected.length === String(razorpay_signature).length && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(String(razorpay_signature)));
    if (!ok) throw new HttpError(400, 'Payment signature verification failed.');
  } else if (razorpay_signature !== 'test_signature') {
    throw new HttpError(400, 'Invalid test payment.');
  }
  res.json(await confirmOrder(order, { status: 'paid', razorpayPaymentId: razorpay_payment_id, paidAt: new Date().toISOString() }));
}));

/** Razorpay webhook (configure in the Razorpay dashboard). Mounted with a raw body parser. */
export async function razorpayWebhook(req, res) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return res.status(501).json({ error: 'Webhook secret not configured.' });
  const sig = crypto.createHmac('sha256', secret).update(req.body).digest('hex');
  if (sig !== req.headers['x-razorpay-signature']) return res.status(400).json({ error: 'Bad signature' });
  const event = JSON.parse(req.body.toString('utf8'));
  if (event.event === 'payment.captured') {
    const p = event.payload.payment.entity;
    const order = await db.orders.findOne((o) => o.payment?.razorpayOrderId === p.order_id);
    if (order && order.status === 'pending') await confirmOrder(order, { status: 'paid', razorpayPaymentId: p.id, paidAt: new Date().toISOString() });
  }
  res.json({ ok: true });
}

export default r;
