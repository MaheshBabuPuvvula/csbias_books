import jwt from 'jsonwebtoken';
import { db } from '../db/store.js';

const SECRET = process.env.JWT_SECRET || 'dev-only-change-me-csbias-books';
const EXPIRES = '7d';

export const signToken = (user) => jwt.sign({ sub: user.id, role: user.role }, SECRET, { expiresIn: EXPIRES });

export const publicUser = (u) => {
  if (!u) return null;
  const { passwordHash, ...rest } = u;
  return rest;
};

/** Attaches req.user when a valid bearer token is present; never rejects. */
export async function optionalAuth(req, _res, next) {
  const h = req.headers.authorization;
  if (h?.startsWith('Bearer ')) {
    try {
      const payload = jwt.verify(h.slice(7), SECRET);
      const user = await db.users.findById(payload.sub);
      if (user && user.status !== 'blocked') req.user = user;
    } catch { /* invalid token: treat as guest */ }
  }
  next();
}

export function requireAuth(req, res, next) {
  optionalAuth(req, res, () => (req.user ? next() : res.status(401).json({ error: 'Please sign in to continue.' })));
}

export function requireAdmin(req, res, next) {
  requireAuth(req, res, () => (req.user.role === 'admin' ? next() : res.status(403).json({ error: 'Admin access required.' })));
}
