import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Book, Discount } from '../lib/types';
import { unitPrice } from '../lib/format';

export interface CartLine { book: Book; quantity: number }
export type ShippingMethod = 'standard' | 'express';

interface CartState {
  lines: CartLine[];
  coupon: Discount | null;
  shippingMethod: ShippingMethod;
  open: boolean;
  lastAdded: string | null;
  add: (book: Book, qty?: number) => void;
  remove: (id: string) => void;
  setQty: (id: string, qty: number) => void;
  clear: () => void;
  setCoupon: (c: Discount | null) => void;
  setShipping: (m: ShippingMethod) => void;
  setOpen: (o: boolean) => void;
  replace: (lines: CartLine[]) => void;
}

const strip = (b: Book): Book => { const { sample, longDescription, ...rest } = b; return rest as Book; };

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [], coupon: null, shippingMethod: 'standard', open: false, lastAdded: null,
      add: (book, qty = 1) => set((s) => {
        const max = Math.max(1, book.stock);
        const existing = s.lines.find((l) => l.book.id === book.id);
        const lines = existing
          ? s.lines.map((l) => (l.book.id === book.id ? { ...l, quantity: Math.min(max, l.quantity + qty) } : l))
          : [...s.lines, { book: strip(book), quantity: Math.min(max, qty) }];
        return { lines, open: true, lastAdded: book.id };
      }),
      remove: (id) => set((s) => ({ lines: s.lines.filter((l) => l.book.id !== id) })),
      setQty: (id, qty) => set((s) => ({
        lines: s.lines.map((l) => (l.book.id === id ? { ...l, quantity: Math.max(1, Math.min(Math.max(1, l.book.stock), qty)) } : l)),
      })),
      clear: () => set({ lines: [], coupon: null }),
      setCoupon: (coupon) => set({ coupon }),
      setShipping: (shippingMethod) => set({ shippingMethod }),
      setOpen: (open) => set({ open }),
      replace: (lines) => set({ lines }),
    }),
    { name: 'csbias.cart', partialize: (s) => ({ lines: s.lines, coupon: s.coupon, shippingMethod: s.shippingMethod }) },
  ),
);

export const SHIPPING_DEFAULT = { freeThreshold: 999, standard: 79, express: 149 };

/** Mirrors server/src/lib/pricing.js so totals are instant in the UI. */
export function cartTotals(lines: CartLine[], coupon: Discount | null, method: ShippingMethod, cfg = SHIPPING_DEFAULT) {
  const mrp = lines.reduce((s, l) => s + l.book.price * l.quantity, 0);
  const subtotal = lines.reduce((s, l) => s + unitPrice(l.book) * l.quantity, 0);
  const savings = mrp - subtotal;
  let discount = 0;
  if (coupon && coupon.active && subtotal >= (coupon.minOrder || 0)) {
    if (coupon.type === 'percent') discount = Math.round((subtotal * coupon.value) / 100);
    if (coupon.type === 'flat') discount = Math.min(coupon.value, subtotal);
  }
  const after = subtotal - discount;
  const freeStandard = after >= cfg.freeThreshold || coupon?.type === 'shipping';
  const shipping = !lines.length ? 0 : method === 'express' ? (freeStandard ? cfg.express - cfg.standard : cfg.express) : freeStandard ? 0 : cfg.standard;
  const count = lines.reduce((s, l) => s + l.quantity, 0);
  return { mrp, subtotal, savings, discount, shipping, total: Math.max(0, after + shipping), count, toFree: Math.max(0, cfg.freeThreshold - after) };
}
