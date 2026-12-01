/**
 * Seed data for the CSB IAS Academy bookstore. Books come from ./catalog-data.js.
 * Customers and orders below are demo data for the admin dashboard only.
 * Run `npm run seed` to reset the database.
 */
import bcrypt from 'bcryptjs';
import { isEmpty, replaceAll } from './store.js';
import { fileURLToPath } from 'node:url';
import { CATEGORIES, BOOKS, PASSAGES, SAMPLE_FRAME, SETTINGS, PLACEHOLDER, GUIDANCE, GUIDANCE_NOTE } from './catalog-data.js';

const AUTHOR = 'CSB IAS Academy';

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function samplePages(title, category) {
  const p = PASSAGES[category];
  return [
    { type: 'title', heading: title, text: `Under the guidance of ${GUIDANCE}` },
    { type: 'dedication', heading: '', text: SAMPLE_FRAME.dedication },
    { type: 'contents', heading: 'Contents', text: SAMPLE_FRAME.contents },
    { type: 'chapter', heading: 'Chapter One', text: p[0] },
    { type: 'text', heading: '', text: p[1] },
    { type: 'text', heading: '', text: p[2] },
    { type: 'chapter', heading: 'Key Takeaways', text: p[0].split('. ')[0] + '. ' + p[2] },
    { type: 'end', heading: 'End of Preview', text: `Continue reading ${title} — order your copy from CSB IAS Academy today.` },
  ];
}

export async function seed() {
  const rand = rng(42);
  const now = Date.now();
  const day = 86400000;

  const categories = CATEGORIES.map(([slug, name, description, color], i) => ({
    id: slug, slug, name, description, color, order: i, createdAt: new Date(now).toISOString(),
  }));

  const authors = [{
    id: 'csb-ias-academy', slug: 'csb-ias-academy', name: AUTHOR,
    bio: `Study materials prepared by CSB IAS Academy, Hyderabad & Vijayawada, under the guidance of ${GUIDANCE}, ${GUIDANCE_NOTE}.`,
    createdAt: new Date(now).toISOString(),
  }];

  const books = BOOKS.map(([slug, title, subtitle, category, , palette, flags, description], i) => {
    const catName = categories.find((c) => c.id === category).name;
    return {
      id: slug,
      slug,
      title,
      subtitle,
      authorId: 'csb-ias-academy',
      author: AUTHOR,
      guidance: GUIDANCE,
      categoryId: category,
      price: PLACEHOLDER.price,
      discountPrice: PLACEHOLDER.discountPrice,
      currency: 'INR',
      rating: 0,
      reviewCount: 0,
      isbn: '',
      publisher: 'CSB IAS Academy',
      language: 'English',
      publishedAt: PLACEHOLDER.publishedAt,
      pages: PLACEHOLDER.pages,
      format: PLACEHOLDER.format,
      formats: [PLACEHOLDER.format],
      description,
      longDescription: `${description}\n\nPublished by CSB IAS Academy under the guidance of ${GUIDANCE}, ${GUIDANCE_NOTE}, this ${catName} book is written for aspirants preparing for the UPSC Civil Services and State Services examinations.`,
      stock: PLACEHOLDER.stock,
      isBestseller: flags.includes('B'),
      isFeatured: flags.includes('F'),
      isNew: flags.includes('N'),
      popularity: 1000 - i * 10 + (flags.includes('B') ? 500 : 0),
      dimensions: { width: 1.4, height: 2.1, thickness: 0.2 },
      cover: BOOKS[i][4] ? { style: 'frame', palette, image: null, wrap: { src: `/uploads/academy/${BOOKS[i][4]}.jpg`, back: [0, 0.466], spine: [0.471, 0.532], front: [0.537, 1] } } : { style: 'frame', palette, image: null },
      sample: samplePages(title, category),
      createdAt: new Date(now - i * 1000).toISOString(),
      updatedAt: new Date(now - i * 1000).toISOString(),
    };
  });

  // No reviews are seeded: ratings appear once real customers review a book.
  const reviews = [];

  const [adminHash, demoHash] = await Promise.all([bcrypt.hash('admin123', 10), bcrypt.hash('reader123', 10)]);
  const demoAddress = {
    id: 'addr-home', label: 'Home', fullName: 'Demo Reader', phone: '9876543210', line1: '42 Lantern Lane',
    line2: 'Indiranagar', city: 'Bengaluru', state: 'Karnataka', postalCode: '560038', country: 'India', isDefault: true,
  };
  const users = [
    { id: 'u-admin', name: 'Store Admin', email: 'admin@csbiasbooks.com', passwordHash: adminHash, role: 'admin', phone: '', addresses: [], status: 'active', createdAt: new Date(now - 400 * day).toISOString() },
    { id: 'u-demo', name: 'Demo Reader', email: 'reader@csbiasbooks.com', passwordHash: demoHash, role: 'customer', phone: '9876543210', addresses: [demoAddress], status: 'active', createdAt: new Date(now - 120 * day).toISOString() },
  ];
  const customerNames = ['Aarav Shah', 'Diya Menon', 'Liam Carter', 'Zara Khan', 'Noah Fernandes', 'Ishita Bose', 'Ethan Wright', 'Kiara Pillai', 'Vivaan Reddy', 'Emma Dsouza', 'Reyansh Gupta', 'Myra Nair'];
  customerNames.forEach((name, i) => users.push({
    id: `u-c${i}`, name, email: `${name.split(' ')[0].toLowerCase()}@example.com`, passwordHash: demoHash,
    role: 'customer', phone: `98${String(10000000 + i * 7919).slice(0, 8)}`, addresses: [], status: 'active',
    createdAt: new Date(now - Math.floor(rand() * 300) * day).toISOString(),
  }));

  const statuses = ['delivered', 'delivered', 'delivered', 'shipped', 'processing', 'confirmed', 'cancelled'];
  const orders = [];
  for (let i = 0; i < 72; i++) {
    const user = users[1 + Math.floor(rand() * (users.length - 1))];
    const count = 1 + Math.floor(rand() * 3);
    const items = [];
    for (let k = 0; k < count; k++) {
      const b = books[Math.floor(rand() * books.length)];
      if (items.some((x) => x.bookId === b.id)) continue;
      items.push({ bookId: b.id, title: b.title, author: b.author, price: b.discountPrice ?? b.price, quantity: 1 + Math.floor(rand() * 2), cover: b.cover });
    }
    const subtotal = items.reduce((s, x) => s + x.price * x.quantity, 0);
    const shipping = subtotal >= 999 ? 0 : 79;
    const created = new Date(now - Math.floor(rand() * 45) * day - Math.floor(rand() * day));
    const status = statuses[Math.floor(rand() * statuses.length)];
    orders.push({
      id: `ORD-${(10240 + i).toString()}`, userId: user.id, email: user.email,
      customer: { name: user.name, email: user.email, phone: user.phone || '9800000000' },
      shippingAddress: { ...demoAddress, fullName: user.name },
      items, subtotal, discount: 0, shipping, total: subtotal + shipping, coupon: null,
      shippingMethod: shipping ? 'standard' : 'free',
      payment: { method: i % 4 === 0 ? 'cod' : 'razorpay', status: status === 'cancelled' ? 'refunded' : 'paid', provider: i % 4 === 0 ? 'cod' : 'razorpay' },
      status, history: [{ status, at: created.toISOString() }],
      createdAt: created.toISOString(), updatedAt: created.toISOString(),
    });
  }
  orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const discounts = [
    { id: 'WELCOME10', code: 'WELCOME10', type: 'percent', value: 10, minOrder: 0, active: true, description: '10% off your first order', usageCount: 18, expiresAt: null },
    { id: 'ASPIRANT150', code: 'ASPIRANT150', type: 'flat', value: 150, minOrder: 1499, active: true, description: '₹150 off orders above ₹1,499', usageCount: 7, expiresAt: null },
    { id: 'FREESHIP', code: 'FREESHIP', type: 'shipping', value: 0, minOrder: 0, active: true, description: 'Free standard shipping', usageCount: 31, expiresAt: null },
  ];

  const settings = [{
    id: 'store',
    bookOfTheDay: SETTINGS.bookOfTheDay,
    heroFeatured: SETTINGS.heroFeatured,
    shipping: { freeThreshold: 999, standard: 79, express: 149 },
  }];

  const wishlists = [{ id: 'u-demo', userId: 'u-demo', bookIds: ['indian-economy', 'environment'] }];

  replaceAll({ books, categories, authors, users, orders, reviews, discounts, settings, wishlists, carts: [], subscribers: [], resetTokens: [] });
  return { books: books.length, users: users.length, orders: orders.length };
}

export async function seedIfEmpty() {
  if (isEmpty()) {
    const r = await seed();
    console.log(`[seed] database created — ${r.books} books, ${r.users} users, ${r.orders} orders`);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  seed().then((r) => console.log('[seed] reset complete', r));
}
