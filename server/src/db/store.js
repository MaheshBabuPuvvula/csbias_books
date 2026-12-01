/**
 * Tiny JSON-file document store with a repository-style API.
 *
 * Every collection exposes the same async methods (find, findOne, findById,
 * insert, update, remove, count). Swapping this module for a real database
 * (PostgreSQL via Prisma, MongoDB, etc.) only requires re-implementing
 * `collection()` with the same signatures — routes never touch the file.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { nanoid } from 'nanoid';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DATA_DIR = path.resolve(__dirname, '../../data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

export const COLLECTIONS = [
  'books', 'categories', 'authors', 'users', 'orders', 'carts',
  'wishlists', 'reviews', 'discounts', 'subscribers', 'resetTokens', 'settings',
];

let state = null;
let writeTimer = null;

function load() {
  if (state) return state;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(DB_FILE)) {
    state = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } else {
    state = {};
  }
  for (const c of COLLECTIONS) state[c] ??= [];
  return state;
}

function persist() {
  clearTimeout(writeTimer);
  writeTimer = setTimeout(() => {
    const tmp = DB_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(state, null, 2));
    fs.renameSync(tmp, DB_FILE);
  }, 40);
}

export function flushSync() {
  clearTimeout(writeTimer);
  fs.writeFileSync(DB_FILE, JSON.stringify(state, null, 2));
}

export function isEmpty() {
  load();
  return state.books.length === 0;
}

export function replaceAll(data) {
  state = {};
  for (const c of COLLECTIONS) state[c] = data[c] ?? [];
  flushSync();
}

const matches = (doc, query) =>
  typeof query === 'function'
    ? query(doc)
    : Object.entries(query).every(([k, v]) => doc[k] === v);

export function collection(name) {
  load();
  const rows = () => state[name];
  return {
    async find(query = {}) {
      return rows().filter((d) => matches(d, query)).map((d) => structuredClone(d));
    },
    async findOne(query) {
      const d = rows().find((x) => matches(x, query));
      return d ? structuredClone(d) : null;
    },
    async findById(id) {
      return this.findOne({ id });
    },
    async insert(doc) {
      const now = new Date().toISOString();
      const row = { id: doc.id ?? nanoid(12), createdAt: now, updatedAt: now, ...doc };
      rows().push(row);
      persist();
      return structuredClone(row);
    },
    async update(id, patch) {
      const i = rows().findIndex((d) => d.id === id);
      if (i === -1) return null;
      rows()[i] = { ...rows()[i], ...patch, id, updatedAt: new Date().toISOString() };
      persist();
      return structuredClone(rows()[i]);
    },
    async remove(id) {
      const before = rows().length;
      state[name] = rows().filter((d) => d.id !== id);
      persist();
      return rows().length !== before;
    },
    async removeWhere(query) {
      state[name] = rows().filter((d) => !matches(d, query));
      persist();
    },
    async count(query = {}) {
      return rows().filter((d) => matches(d, query)).length;
    },
  };
}

export const db = Object.fromEntries(COLLECTIONS.map((c) => [c, collection(c)]));
