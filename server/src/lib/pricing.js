/**
 * Single source of truth for order maths. The client mirrors this logic for
 * instant UI feedback, but the server always recalculates before charging.
 */
export const unitPrice = (book) => book.discountPrice ?? book.price;

export function couponDiscount(coupon, subtotal) {
  if (!coupon || !coupon.active) return 0;
  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) return 0;
  if (subtotal < (coupon.minOrder || 0)) return 0;
  if (coupon.type === 'percent') return Math.round((subtotal * coupon.value) / 100);
  if (coupon.type === 'flat') return Math.min(coupon.value, subtotal);
  return 0;
}

export function shippingCost({ method, subtotalAfterDiscount, coupon, config }) {
  const { freeThreshold = 999, standard = 79, express = 149 } = config || {};
  const freeStandard = subtotalAfterDiscount >= freeThreshold || coupon?.type === 'shipping';
  if (method === 'express') return freeStandard ? express - standard : express;
  if (method === 'pickup') return 0;
  return freeStandard ? 0 : standard;
}

export function computeTotals({ lines, coupon, method = 'standard', config }) {
  const mrp = lines.reduce((s, l) => s + l.book.price * l.quantity, 0);
  const subtotal = lines.reduce((s, l) => s + unitPrice(l.book) * l.quantity, 0);
  const savings = mrp - subtotal;
  const discount = couponDiscount(coupon, subtotal);
  const shipping = lines.length ? shippingCost({ method, subtotalAfterDiscount: subtotal - discount, coupon, config }) : 0;
  return { mrp, subtotal, savings, discount, shipping, total: Math.max(0, subtotal - discount + shipping) };
}
