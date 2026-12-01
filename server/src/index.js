import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { seedIfEmpty } from './db/seed.js';
import catalog from './routes/catalog.js';
import account from './routes/account.js';
import orders, { razorpayWebhook } from './routes/orders.js';
import admin, { UPLOAD_DIR } from './routes/admin.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// In dev the API always uses 4000 (Vite proxies to it); in production it honours PORT.
const PORT = Number(process.env.API_PORT) || (process.argv.includes('--dev') ? 4000 : Number(process.env.PORT) || 4000);
const CLIENT_DIST = path.resolve(__dirname, '../../client/dist');

await seedIfEmpty();

const app = express();
app.disable('x-powered-by');
app.use(cors({ origin: process.env.CLIENT_URL || true }));

// Razorpay webhooks need the raw body for signature checks.
app.post('/api/payments/razorpay/webhook', express.raw({ type: 'application/json' }), razorpayWebhook);
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => res.json({ ok: true, time: new Date().toISOString() }));
app.use('/api', catalog);
app.use('/api', account);
app.use('/api', orders);
app.use('/api/admin', admin);
app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '30d' }));

app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

// In production, serve the built client from the same origin.
if (fs.existsSync(CLIENT_DIST)) {
  app.use(express.static(CLIENT_DIST, { maxAge: '1h', index: false }));
  app.get(/^(?!\/api|\/uploads).*/, (_req, res) => res.sendFile(path.join(CLIENT_DIST, 'index.html')));
}

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Something went wrong on our side.' : err.message });
});

app.listen(PORT, () => console.log(`[api] CSB IAS Academy bookstore API listening on http://localhost:${PORT}`));
