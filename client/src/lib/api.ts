/**
 * Data API used by every page. In this static build it runs entirely in the
 * browser (see ./localDb.ts) — no server is needed, so the site deploys to
 * Vercel as plain static files. Function names and return shapes match the
 * Express API on the `backup/fullstack-express` branch, so switching back to a
 * real server later only means replacing the bodies below with fetch() calls.
 */
import type { Author, Book, Category, Discount, HomeData, Order, Paged, Review, StoreSettings, User, Address, OrderStatus } from './types';
import { clone, db, EMAIL, hashPassword, HttpError, nowIso, persist, slugify, uid, wait, type StoredUser } from './localDb';

const TOKEN_KEY = 'csbias.token';

export const tokenStore = {
  get: () => { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } },
  set: (t: string | null) => { try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ } },
};

export { HttpError as ApiError };

export interface BookQuery {
  q?: string; category?: string; author?: string; minPrice?: number; maxPrice?: number; minRating?: number;
  bestseller?: boolean; isNew?: boolean; discount?: boolean; featured?: boolean; sort?: string; page?: number; limit?: number; ids?: string;
}

/* ---------------- internal helpers ---------------- */

const fail = (status: number, message: string): never => { throw new HttpError(status, message); };
const unit = (b: Book) => b.discountPrice ?? b.price;
const summary = (b: Book): Book => { const { sample, longDescription, ...rest } = b; return clone(rest) as Book; };
const publicUser = (u: StoredUser): User => { const { passwordHash, ...rest } = u; return clone(rest); };
const tokenFor = (u: StoredUser) => `local.${u.id}.${uid(12)}`;

async function currentUser(required = true) {
  const d = await db();
  const t = tokenStore.get();
  const id = t?.startsWith('local.') ? t.split('.')[1] : null;
  const u = id ? d.users.find((x) => x.id === id && x.status !== 'blocked') : undefined;
  if (!u && required) fail(401, 'Please sign in to continue.');
  return u as StoredUser;
}
async function requireAdmin() {
  const u = await currentUser();
  if (u.role !== 'admin') fail(403, 'Admin access required.');
  return u;
}
/** Run an operation, simulate a short network delay, and return a deep copy. */
async function run<T>(fn: () => T | Promise<T>, save = false): Promise<T> {
  await wait(save ? 160 : 60);
  const out = await fn();
  if (save) persist();
  return clone(out);
}

function couponDiscount(c: Discount | undefined | null, subtotal: number) {
  if (!c || !c.active || (c.expiresAt && new Date(c.expiresAt) < new Date()) || subtotal < (c.minOrder || 0)) return 0;
  if (c.type === 'percent') return Math.round((subtotal * c.value) / 100);
  if (c.type === 'flat') return Math.min(c.value, subtotal);
  return 0;
}

async function adjustStock(items: { bookId: string; quantity: number }[], dir: 1 | -1) {
  const d = await db();
  for (const i of items) {
    const b = d.books.find((x) => x.id === i.bookId);
    if (b) { b.stock = Math.max(0, b.stock + dir * i.quantity); if (dir < 0) b.popularity += i.quantity * 5; }
  }
}

async function confirmOrder(o: Order, payment: Partial<Order['payment']>) {
  const d = await db();
  await adjustStock(o.items, -1);
  if (o.coupon) { const c = d.discounts.find((x) => x.code === o.coupon); if (c) c.usageCount += 1; }
  if (o.userId) d.carts[o.userId] = [];
  o.status = 'confirmed';
  o.payment = { ...o.payment, ...payment };
  o.history.push({ status: 'confirmed', at: nowIso() });
  return o;
}

function recalcRating(d: Awaited<ReturnType<typeof db>>, bookId: string) {
  const b = d.books.find((x) => x.id === bookId);
  if (!b) return;
  const approved = d.reviews.filter((r) => r.bookId === bookId && r.status === 'approved');
  b.reviewCount = approved.length;
  b.rating = approved.length ? Math.round((approved.reduce((s, r) => s + r.rating, 0) / approved.length) * 10) / 10 : 0;
}

/* ---------------- public API ---------------- */

export const api = {
  home: () => run(async (): Promise<HomeData> => {
    const d = await db();
    const pop = [...d.books].sort((a, b) => b.popularity - a.popularity);
    const byId = (id: string) => d.books.find((b) => b.id === id);
    const hero = byId(d.settings.heroFeatured) ?? pop[0];
    return {
      featured: d.books.filter((b) => b.isFeatured).slice(0, 8).map(summary),
      bestsellers: pop.filter((b) => b.isBestseller).slice(0, 12).map(summary),
      newArrivals: d.books.filter((b) => b.isNew).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, 10).map(summary),
      shelf: pop.slice(0, 30).map(summary),
      hero: [hero, ...pop.filter((b) => b.id !== hero.id).slice(0, 6)].map(summary),
      bookOfTheDay: byId(d.settings.bookOfTheDay) ?? pop[0],
    };
  }),

  books: (q: BookQuery = {}) => run(async (): Promise<Paged<Book>> => {
    const d = await db();
    let books = [...d.books];
    const list = (v: string) => v.split(',').filter(Boolean);
    if (q.ids) { const s = new Set(list(q.ids)); books = books.filter((b) => s.has(b.id)); }
    if (q.q) { const n = q.q.toLowerCase().trim(); books = books.filter((b) => [b.title, b.subtitle, b.author, b.isbn, b.publisher, b.categoryId].some((f) => f?.toLowerCase().includes(n))); }
    if (q.category) { const c = list(q.category); books = books.filter((b) => c.includes(b.categoryId)); }
    if (q.author) { const a = list(q.author); books = books.filter((b) => a.includes(b.authorId)); }
    if (q.minPrice) books = books.filter((b) => unit(b) >= q.minPrice!);
    if (q.maxPrice) books = books.filter((b) => unit(b) <= q.maxPrice!);
    if (q.minRating) books = books.filter((b) => b.rating >= q.minRating!);
    if (q.bestseller) books = books.filter((b) => b.isBestseller);
    if (q.isNew) books = books.filter((b) => b.isNew);
    if (q.featured) books = books.filter((b) => b.isFeatured);
    if (q.discount) books = books.filter((b) => b.discountPrice != null && b.discountPrice < b.price);
    const sorters: Record<string, (a: Book, b: Book) => number> = {
      popularity: (a, b) => b.popularity - a.popularity,
      'price-asc': (a, b) => unit(a) - unit(b),
      'price-desc': (a, b) => unit(b) - unit(a),
      newest: (a, b) => b.publishedAt.localeCompare(a.publishedAt),
      rating: (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount,
      title: (a, b) => a.title.localeCompare(b.title),
    };
    books.sort(sorters[q.sort ?? 'popularity'] ?? sorters.popularity);
    const limit = Math.min(Math.max(q.limit ?? 24, 1), 100);
    const page = Math.max(q.page ?? 1, 1);
    return { items: books.slice((page - 1) * limit, page * limit).map(summary), total: books.length, page, pages: Math.ceil(books.length / limit) };
  }),

  book: (slug: string) => run(async (): Promise<Book> => {
    const d = await db();
    const b = d.books.find((x) => x.slug === slug || x.id === slug) ?? fail(404, 'Book not found');
    return { ...b, category: d.categories.find((c) => c.id === b.categoryId), authorBio: d.authors.find((a) => a.id === b.authorId)?.bio ?? '' };
  }),

  related: (slug: string) => run(async () => {
    const d = await db();
    const book = d.books.find((x) => x.slug === slug) ?? fail(404, 'Book not found');
    return d.books.filter((b) => b.id !== book.id)
      .map((b) => ({ b, s: (b.categoryId === book.categoryId ? 10 : 0) + b.popularity / 1000 }))
      .sort((x, y) => y.s - x.s).slice(0, 8).map((x) => summary(x.b));
  }),

  reviews: (slug: string) => run(async () => {
    const d = await db();
    const book = d.books.find((x) => x.slug === slug) ?? fail(404, 'Book not found');
    return d.reviews.filter((r) => r.bookId === book.id && r.status === 'approved').sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }),

  addReview: (slug: string, r: { rating: number; title: string; body: string }) => run(async (): Promise<Review> => {
    const d = await db();
    const user = await currentUser();
    const book = d.books.find((x) => x.slug === slug) ?? fail(404, 'Book not found');
    const rating = Math.round(r.rating);
    if (!(rating >= 1 && rating <= 5)) fail(400, 'Rating must be between 1 and 5.');
    if (r.body.trim().length < 10) fail(400, 'Please write at least a sentence (10+ characters).');
    const verified = d.orders.some((o) => o.userId === user.id && o.items.some((i) => i.bookId === book.id));
    const review: Review = { id: uid(), bookId: book.id, userId: user.id, name: user.name, rating, title: r.title.slice(0, 120), body: r.body.slice(0, 2000), status: 'approved', verified, createdAt: nowIso() };
    d.reviews.push(review);
    recalcRating(d, book.id);
    return review;
  }, true),

  categories: () => run(async () => {
    const d = await db();
    return [...d.categories].sort((a, b) => a.order - b.order).map((c) => {
      const inCat = d.books.filter((b) => b.categoryId === c.id);
      return { ...c, count: inCat.length, preview: inCat.slice(0, 3).map(summary) };
    });
  }),

  authors: () => run(async () => {
    const d = await db();
    return d.authors.map((a) => ({ ...a, count: d.books.filter((b) => b.authorId === a.id).length })).sort((a, b) => a.name.localeCompare(b.name));
  }),

  publicSettings: () => run(async () => ({ shipping: (await db()).settings.shipping })),

  validateCoupon: (code: string, subtotal: number) => run(async (): Promise<Discount> => {
    const d = await db();
    const c = d.discounts.find((x) => x.code === code.trim().toUpperCase());
    if (!c || !c.active) fail(404, 'That code is not valid.');
    if (c!.expiresAt && new Date(c!.expiresAt) < new Date()) fail(400, 'This code has expired.');
    if (subtotal < (c!.minOrder || 0)) fail(400, `Add ₹${c!.minOrder - subtotal} more to use this code.`);
    return { ...c!, amount: couponDiscount(c, subtotal) };
  }),

  subscribe: (email: string) => run(async () => {
    const d = await db();
    const e = email.trim().toLowerCase();
    if (!EMAIL.test(e)) fail(400, 'Please enter a valid email address.');
    const already = d.subscribers.includes(e);
    if (!already) d.subscribers.push(e);
    return { ok: true as const, already };
  }, true),

  /* ---------- auth & profile ---------- */

  register: (b: { name: string; email: string; password: string }) => run(async () => {
    const d = await db();
    const email = b.email.trim().toLowerCase();
    if (b.name.trim().length < 2) fail(400, 'Please enter your name.');
    if (!EMAIL.test(email)) fail(400, 'Please enter a valid email address.');
    if (b.password.length < 6) fail(400, 'Password must be at least 6 characters.');
    if (d.users.some((u) => u.email === email)) fail(409, 'An account with this email already exists.');
    const user: StoredUser = { id: uid(), name: b.name.trim(), email, passwordHash: await hashPassword(b.password), role: 'customer', phone: '', addresses: [], status: 'active', createdAt: nowIso() };
    d.users.push(user);
    return { token: tokenFor(user), user: publicUser(user) };
  }, true),

  login: (b: { email: string; password: string }) => run(async () => {
    const d = await db();
    const user = d.users.find((u) => u.email === b.email.trim().toLowerCase());
    if (!user || user.passwordHash !== (await hashPassword(b.password))) fail(401, 'Incorrect email or password.');
    if (user!.status === 'blocked') fail(403, 'This account has been suspended. Please contact support.');
    return { token: tokenFor(user!), user: publicUser(user!) };
  }),

  forgot: (email: string) => run(async () => {
    const d = await db();
    const user = d.users.find((u) => u.email === email.trim().toLowerCase());
    const res: { ok: true; message: string; devResetLink?: string } = { ok: true, message: 'If an account exists for that email, a reset link has been sent.' };
    if (user) {
      const token = uid(24);
      d.resetTokens = d.resetTokens.filter((t) => t.userId !== user.id).concat({ token, userId: user.id, expiresAt: Date.now() + 3600_000 });
      // No email service in the static build: show the link on screen instead.
      res.devResetLink = `${location.origin}/reset-password?token=${token}`;
    }
    return res;
  }, true),

  reset: (token: string, password: string) => run(async () => {
    const d = await db();
    if (password.length < 6) fail(400, 'Password must be at least 6 characters.');
    const rec = d.resetTokens.find((t) => t.token === token);
    if (!rec || rec.expiresAt < Date.now()) fail(400, 'This reset link is invalid or has expired.');
    const user = d.users.find((u) => u.id === rec!.userId)!;
    user.passwordHash = await hashPassword(password);
    d.resetTokens = d.resetTokens.filter((t) => t !== rec);
    return { token: tokenFor(user), user: publicUser(user) };
  }, true),

  me: () => run(async () => publicUser(await currentUser())),

  updateMe: (b: Partial<User>) => run(async () => {
    const d = await db();
    const u = await currentUser();
    if (b.name !== undefined) u.name = b.name;
    if (b.phone !== undefined) u.phone = b.phone;
    if (b.email && b.email !== u.email) {
      const email = b.email.trim().toLowerCase();
      if (!EMAIL.test(email)) fail(400, 'Please enter a valid email address.');
      if (d.users.some((x) => x.email === email)) fail(409, 'That email is already in use.');
      u.email = email;
    }
    return publicUser(u);
  }, true),

  changePassword: (currentPassword: string, newPassword: string) => run(async () => {
    const u = await currentUser();
    if (u.passwordHash !== (await hashPassword(currentPassword))) fail(400, 'Current password is incorrect.');
    if (newPassword.length < 6) fail(400, 'New password must be at least 6 characters.');
    u.passwordHash = await hashPassword(newPassword);
    return { ok: true as const };
  }, true),

  addAddress: (a: Partial<Address>) => run(async () => {
    const u = await currentUser();
    const addr = { ...a, id: uid(8) } as Address;
    if (addr.isDefault || !u.addresses.length) { u.addresses.forEach((x) => (x.isDefault = false)); addr.isDefault = true; }
    u.addresses.push(addr);
    return u.addresses;
  }, true),

  updateAddress: (id: string, a: Partial<Address>) => run(async () => {
    const u = await currentUser();
    u.addresses = u.addresses.map((x) => (x.id === id ? { ...x, ...a, id } : a.isDefault ? { ...x, isDefault: false } : x));
    return u.addresses;
  }, true),

  deleteAddress: (id: string) => run(async () => {
    const u = await currentUser();
    u.addresses = u.addresses.filter((x) => x.id !== id);
    if (u.addresses.length && !u.addresses.some((x) => x.isDefault)) u.addresses[0].isDefault = true;
    return u.addresses;
  }, true),

  wishlist: () => run(async () => {
    const d = await db();
    const u = await currentUser();
    const ids = d.wishlists[u.id] ?? [];
    return { bookIds: ids, books: d.books.filter((b) => ids.includes(b.id)).map(summary) };
  }),

  saveWishlist: (bookIds: string[]) => run(async () => {
    const d = await db();
    const u = await currentUser();
    d.wishlists[u.id] = [...new Set(bookIds)];
    return { bookIds: d.wishlists[u.id] };
  }, true),

  cart: () => run(async () => ({ items: (await db()).carts[(await currentUser()).id] ?? [] })),

  saveCart: (items: { bookId: string; quantity: number }[]) => run(async () => {
    const d = await db();
    d.carts[(await currentUser()).id] = items.map((i) => ({ bookId: i.bookId, quantity: Math.max(1, Math.min(99, i.quantity)) }));
    return { items: d.carts[(await currentUser()).id] };
  }, true),

  /* ---------- orders & payments (test mode) ---------- */

  createOrder: (body: unknown) => run(async (): Promise<Order> => {
    const d = await db();
    const user = await currentUser(false);
    const b = body as {
      items: { bookId: string; quantity: number }[]; customer: { name: string; email: string; phone: string };
      shippingAddress: Address & { save?: boolean }; shippingMethod: 'standard' | 'express'; couponCode?: string; paymentMethod: 'razorpay' | 'cod'; notes?: string;
    };
    if (!b.items?.length) fail(400, 'Your cart is empty.');
    if (!b.customer?.name || !EMAIL.test(b.customer.email || '')) fail(400, 'Please provide your name and a valid email.');
    const lines = b.items.map((i) => {
      const book = d.books.find((x) => x.id === i.bookId) ?? fail(400, 'One of the books in your cart is no longer available.');
      if (book.stock < i.quantity) fail(409, `Only ${book.stock} copies of “${book.title}” are left in stock.`);
      return { book, quantity: i.quantity };
    });
    const coupon = b.couponCode ? d.discounts.find((x) => x.code === b.couponCode!.toUpperCase()) : undefined;
    const mrp = lines.reduce((s, l) => s + l.book.price * l.quantity, 0);
    const subtotal = lines.reduce((s, l) => s + unit(l.book) * l.quantity, 0);
    const discount = couponDiscount(coupon, subtotal);
    const cfg = d.settings.shipping;
    const freeStd = subtotal - discount >= cfg.freeThreshold || coupon?.type === 'shipping';
    const shipping = b.shippingMethod === 'express' ? (freeStd ? cfg.express - cfg.standard : cfg.express) : freeStd ? 0 : cfg.standard;
    const { save, ...shippingAddress } = b.shippingAddress;
    const order: Order = {
      id: `ORD-${Date.now().toString(36).toUpperCase()}${uid(3).toUpperCase()}`,
      userId: user?.id ?? null, email: b.customer.email.toLowerCase(), customer: { ...b.customer, email: b.customer.email.toLowerCase() },
      shippingAddress: { ...shippingAddress, id: uid(6) },
      items: lines.map(({ book, quantity }) => ({ bookId: book.id, title: book.title, author: book.author, price: unit(book), mrp: book.price, quantity, cover: book.cover })),
      mrp, subtotal, savings: mrp - subtotal, discount, shipping, total: Math.max(0, subtotal - discount + shipping),
      coupon: discount > 0 || coupon?.type === 'shipping' ? coupon?.code ?? null : null,
      shippingMethod: b.shippingMethod, notes: (b.notes ?? '').slice(0, 500),
      payment: { method: b.paymentMethod, status: b.paymentMethod === 'cod' ? 'pending' : 'awaiting', provider: b.paymentMethod },
      status: 'pending', history: [{ status: 'pending', at: nowIso() }], createdAt: nowIso(),
    };
    if (user && save && !user.addresses.some((a) => a.line1 === shippingAddress.line1 && a.postalCode === shippingAddress.postalCode)) {
      user.addresses.push({ ...shippingAddress, id: uid(8), label: shippingAddress.label || 'Saved', isDefault: !user.addresses.length });
    }
    d.orders.unshift(order);
    if (b.paymentMethod === 'cod') await confirmOrder(order, { status: 'pending' });
    return order;
  }, true),

  myOrders: () => run(async () => {
    const d = await db();
    const u = await currentUser();
    return d.orders.filter((o) => o.userId === u.id || o.email === u.email);
  }),

  order: (id: string, email?: string) => run(async () => {
    const d = await db();
    const u = await currentUser(false);
    const o = d.orders.find((x) => x.id === id);
    const ok = o && (u?.role === 'admin' || (u && o.userId === u.id) || (email && o.email === email.toLowerCase()));
    if (!ok) fail(404, 'Order not found.');
    return o!;
  }),

  cancelOrder: (id: string) => run(async () => {
    const d = await db();
    const u = await currentUser();
    const o = d.orders.find((x) => x.id === id && x.userId === u.id) ?? fail(404, 'Order not found.');
    if (!['pending', 'confirmed', 'processing'].includes(o.status)) fail(400, 'This order can no longer be cancelled.');
    if (o.status !== 'pending') await adjustStock(o.items, 1);
    o.status = 'cancelled';
    o.history.push({ status: 'cancelled', at: nowIso() });
    return o;
  }, true),

  // Static build: always Razorpay test mode (a simulated payment screen). Live
  // payments need a server to create orders and verify signatures securely.
  paymentConfig: () => run(async () => ({ enabled: false, keyId: null as string | null, mode: 'test' as 'live' | 'test' })),

  razorpayOrder: (orderId: string) => run(async () => {
    const d = await db();
    const o = d.orders.find((x) => x.id === orderId && x.status === 'pending') ?? fail(400, 'Order is not awaiting payment.');
    o.payment.razorpayOrderId = `order_test_${uid(12)}`;
    return { mode: 'test' as 'live' | 'test', razorpayOrderId: o.payment.razorpayOrderId, amount: Math.round(o.total * 100), currency: 'INR', keyId: null as string | null };
  }, true),

  verifyPayment: (b: { orderId: string; razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => run(async () => {
    const d = await db();
    const o = d.orders.find((x) => x.id === b.orderId) ?? fail(404, 'Order not found.');
    if (o.status !== 'pending') return o;
    if (o.payment.razorpayOrderId !== b.razorpay_order_id || b.razorpay_signature !== 'test_signature') fail(400, 'Invalid test payment.');
    return confirmOrder(o, { status: 'paid', razorpayPaymentId: b.razorpay_payment_id });
  }, true),

  /* ---------- admin ---------- */

  admin: {
    stats: () => run(async (): Promise<AdminStats> => {
      await requireAdmin();
      const d = await db();
      const paid = d.orders.filter((o) => !['cancelled', 'pending'].includes(o.status));
      const totalSales = paid.reduce((s, o) => s + o.total, 0);
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const sales = Array.from({ length: 30 }, (_, i) => {
        const key = new Date(today.getTime() - (29 - i) * 86400000).toISOString().slice(0, 10);
        const day = paid.filter((o) => o.createdAt.slice(0, 10) === key);
        return { date: key, revenue: day.reduce((s, o) => s + o.total, 0), orders: day.length };
      });
      const byStatus = Object.entries(d.orders.reduce<Record<string, number>>((m, o) => ((m[o.status] = (m[o.status] || 0) + 1), m), {})).map(([status, count]) => ({ status, count }));
      const catSales = d.categories.map((c) => ({
        name: c.name,
        revenue: paid.reduce((s, o) => s + o.items.filter((i) => d.books.find((b) => b.id === i.bookId)?.categoryId === c.id).reduce((t, i) => t + i.price * i.quantity, 0), 0),
      })).sort((a, b) => b.revenue - a.revenue);
      const sold: Record<string, number> = {};
      for (const o of paid) for (const i of o.items) sold[i.bookId] = (sold[i.bookId] || 0) + i.quantity;
      return {
        totalSales, totalOrders: d.orders.length, totalCustomers: d.users.filter((u) => u.role === 'customer').length, totalBooks: d.books.length,
        avgOrderValue: paid.length ? Math.round(totalSales / paid.length) : 0,
        pendingReviews: d.reviews.filter((r) => r.status === 'pending').length,
        lowStock: d.books.filter((b) => b.stock <= 10).sort((a, b) => a.stock - b.stock).map(summary),
        sales, byStatus, catSales,
        topBooks: Object.entries(sold).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, qty]) => { const b = d.books.find((x) => x.id === id); return { id, title: b?.title ?? id, author: b?.author, qty, cover: b?.cover }; }),
        recentOrders: d.orders.slice(0, 6),
      };
    }),

    books: () => run(async () => { await requireAdmin(); return (await db()).books.map(summary).sort((a, b) => a.title.localeCompare(b.title)); }),

    createBook: (b: Partial<Book>) => run(async () => {
      await requireAdmin();
      const d = await db();
      if (!b.title || !b.author || !b.categoryId || !b.price) fail(400, 'Title, author, category and price are required.');
      let id = slugify(b.title!);
      if (d.books.some((x) => x.id === id)) id = `${id}-${uid(4)}`;
      const authorId = slugify(b.author!);
      if (!d.authors.some((a) => a.id === authorId)) d.authors.push({ id: authorId, slug: authorId, name: b.author!, bio: '' });
      const book = {
        subtitle: '', currency: 'INR', rating: 0, reviewCount: 0, popularity: 0, language: 'English', format: 'Paperback', formats: ['Paperback'],
        pages: 300, stock: 0, isBestseller: false, isFeatured: false, isNew: true, discountPrice: null, publishedAt: nowIso().slice(0, 10),
        isbn: '', publisher: 'CSB IAS Academy', longDescription: b.description ?? '', dimensions: { width: 1.4, height: 2.1, thickness: 0.25 },
        sample: [{ type: 'title', heading: b.title, text: b.author }, { type: 'chapter', heading: 'Chapter One', text: b.description || 'Preview coming soon.' }, { type: 'end', heading: 'End of Preview', text: `Continue reading ${b.title}.` }],
        ...b, id, slug: id, authorId, createdAt: nowIso(),
      } as Book;
      d.books.push(book);
      return book;
    }, true),

    updateBook: (id: string, patch: Partial<Book>) => run(async () => {
      await requireAdmin();
      const d = await db();
      const b = d.books.find((x) => x.id === id) ?? fail(404, 'Book not found');
      const { id: _i, slug: _s, ...rest } = patch;
      Object.assign(b, rest);
      if (patch.author) {
        b.authorId = slugify(patch.author);
        if (!d.authors.some((a) => a.id === b.authorId)) d.authors.push({ id: b.authorId, slug: b.authorId, name: patch.author, bio: '' });
      }
      return b;
    }, true),

    deleteBook: (id: string) => run(async () => {
      await requireAdmin();
      const d = await db();
      d.books = d.books.filter((b) => b.id !== id);
      d.reviews = d.reviews.filter((r) => r.bookId !== id);
      return { ok: true };
    }, true),

    /** No file server in the static build: the image is stored in this browser as a data URL (max ~1.5 MB). */
    uploadCover: (file: File) => run(async () => {
      await requireAdmin();
      if (!/^image\/(png|jpe?g|webp|avif)$/.test(file.type)) fail(400, 'Please upload a PNG, JPG, WEBP or AVIF image.');
      if (file.size > 1.5 * 1024 * 1024) fail(400, 'Please use an image under 1.5 MB in this static version.');
      const url = await new Promise<string>((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(String(r.result)); r.onerror = reject; r.readAsDataURL(file); });
      return { url };
    }),

    updateInventory: (updates: { id: string; stock: number }[]) => run(async () => {
      await requireAdmin();
      const d = await db();
      for (const u of updates) { const b = d.books.find((x) => x.id === u.id); if (b) b.stock = Math.max(0, u.stock); }
      return { ok: true, count: updates.length };
    }, true),

    createCategory: (c: Partial<Category>) => run(async () => {
      await requireAdmin();
      const d = await db();
      if (!c.name) fail(400, 'Name is required.');
      const id = slugify(c.name!);
      if (d.categories.some((x) => x.id === id)) fail(409, 'Category already exists.');
      const cat: Category = { id, slug: id, name: c.name!, description: c.description ?? '', color: c.color ?? '#7a2335', order: d.categories.length };
      d.categories.push(cat);
      return cat;
    }, true),

    updateCategory: (id: string, c: Partial<Category>) => run(async () => {
      await requireAdmin();
      const cat = (await db()).categories.find((x) => x.id === id) ?? fail(404, 'Category not found');
      Object.assign(cat, { name: c.name ?? cat.name, description: c.description ?? cat.description, color: c.color ?? cat.color });
      return cat;
    }, true),

    deleteCategory: (id: string) => run(async () => {
      await requireAdmin();
      const d = await db();
      if (d.books.some((b) => b.categoryId === id)) fail(400, 'Move or delete the books in this category first.');
      d.categories = d.categories.filter((c) => c.id !== id);
      return { ok: true };
    }, true),

    createAuthor: (a: Partial<Author>) => run(async () => {
      await requireAdmin();
      const d = await db();
      if (!a.name) fail(400, 'Name is required.');
      const id = slugify(a.name!);
      if (d.authors.some((x) => x.id === id)) fail(409, 'Author already exists.');
      const author: Author = { id, slug: id, name: a.name!, bio: a.bio ?? '' };
      d.authors.push(author);
      return author;
    }, true),

    updateAuthor: (id: string, a: Partial<Author>) => run(async () => {
      await requireAdmin();
      const d = await db();
      const author = d.authors.find((x) => x.id === id) ?? fail(404, 'Author not found');
      if (a.name) { author.name = a.name; d.books.filter((b) => b.authorId === id).forEach((b) => (b.author = a.name!)); }
      if (a.bio !== undefined) author.bio = a.bio;
      return author;
    }, true),

    deleteAuthor: (id: string) => run(async () => {
      await requireAdmin();
      const d = await db();
      if (d.books.some((b) => b.authorId === id)) fail(400, 'This author still has books in the catalogue.');
      d.authors = d.authors.filter((a) => a.id !== id);
      return { ok: true };
    }, true),

    orders: () => run(async () => { await requireAdmin(); return (await db()).orders; }),

    updateOrder: (id: string, b: { status?: string; trackingNumber?: string }) => run(async () => {
      await requireAdmin();
      const o = (await db()).orders.find((x) => x.id === id) ?? fail(404, 'Order not found');
      if (b.trackingNumber !== undefined) o.trackingNumber = b.trackingNumber;
      if (b.status && b.status !== o.status) {
        if (b.status === 'cancelled' && o.status !== 'pending') await adjustStock(o.items, 1);
        o.status = b.status as OrderStatus;
        o.history.push({ status: o.status, at: nowIso() });
        if (o.status === 'delivered' && o.payment.method === 'cod') o.payment.status = 'paid';
      }
      return o;
    }, true),

    customers: () => run(async () => {
      await requireAdmin();
      const d = await db();
      return d.users.map((u) => {
        const mine = d.orders.filter((o) => o.userId === u.id);
        return { ...publicUser(u), orders: mine.length, spent: mine.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + o.total, 0) };
      }).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }),

    updateCustomer: (id: string, b: Partial<User>) => run(async () => {
      const me = await requireAdmin();
      if (id === me.id && b.status === 'blocked') fail(400, 'You cannot block your own account.');
      const u = (await db()).users.find((x) => x.id === id) ?? fail(404, 'Customer not found');
      Object.assign(u, { status: b.status ?? u.status, role: b.role ?? u.role, name: b.name ?? u.name, phone: b.phone ?? u.phone });
      return publicUser(u);
    }, true),

    discounts: () => run(async () => { await requireAdmin(); return (await db()).discounts; }),

    createDiscount: (x: Partial<Discount>) => run(async () => {
      await requireAdmin();
      const d = await db();
      const code = (x.code ?? '').trim().toUpperCase();
      if (!/^[A-Z0-9]{3,20}$/.test(code)) fail(400, 'Codes must be 3–20 letters or numbers.');
      if (d.discounts.some((c) => c.code === code)) fail(409, 'Code already exists.');
      const disc: Discount = { id: code, code, type: x.type ?? 'percent', value: Number(x.value) || 0, minOrder: Number(x.minOrder) || 0, active: x.active !== false, description: x.description ?? '', usageCount: 0, expiresAt: x.expiresAt ?? null };
      d.discounts.push(disc);
      return disc;
    }, true),

    updateDiscount: (id: string, x: Partial<Discount>) => run(async () => {
      await requireAdmin();
      const disc = (await db()).discounts.find((c) => c.id === id) ?? fail(404, 'Discount not found');
      Object.assign(disc, x, { id: disc.id, code: disc.code });
      return disc;
    }, true),

    deleteDiscount: (id: string) => run(async () => {
      await requireAdmin();
      const d = await db();
      d.discounts = d.discounts.filter((c) => c.id !== id);
      return { ok: true };
    }, true),

    reviews: () => run(async () => {
      await requireAdmin();
      const d = await db();
      return d.reviews.map((r) => ({ ...r, bookTitle: d.books.find((b) => b.id === r.bookId)?.title ?? '—' })).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }),

    updateReview: (id: string, status: string) => run(async () => {
      await requireAdmin();
      const d = await db();
      const r = d.reviews.find((x) => x.id === id) ?? fail(404, 'Review not found');
      r.status = status as Review['status'];
      recalcRating(d, r.bookId);
      return r;
    }, true),

    deleteReview: (id: string) => run(async () => {
      await requireAdmin();
      const d = await db();
      const r = d.reviews.find((x) => x.id === id) ?? fail(404, 'Review not found');
      d.reviews = d.reviews.filter((x) => x !== r);
      recalcRating(d, r.bookId);
      return { ok: true };
    }, true),

    settings: () => run(async () => { await requireAdmin(); return (await db()).settings; }),

    updateSettings: (s: Partial<StoreSettings>) => run(async () => {
      await requireAdmin();
      const d = await db();
      if (s.bookOfTheDay) d.settings.bookOfTheDay = s.bookOfTheDay;
      if (s.heroFeatured) d.settings.heroFeatured = s.heroFeatured;
      if (s.shipping) d.settings.shipping = s.shipping;
      return d.settings;
    }, true),
  },
};

export interface AdminStats {
  totalSales: number; totalOrders: number; totalCustomers: number; totalBooks: number; avgOrderValue: number; pendingReviews: number;
  lowStock: Pick<Book, 'id' | 'title' | 'author' | 'stock' | 'cover'>[];
  sales: { date: string; revenue: number; orders: number }[];
  byStatus: { status: string; count: number }[];
  catSales: { name: string; revenue: number }[];
  topBooks: { id: string; title: string; author?: string; qty: number; cover?: Book['cover'] }[];
  recentOrders: Order[];
}
