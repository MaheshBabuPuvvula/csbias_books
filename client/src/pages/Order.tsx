import { Link, useParams, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { Check, Package, PackageCheck, Truck, Home, Clock, XCircle } from 'lucide-react';
import { api } from '../lib/api';
import { CoverImage } from '../components/book/CssBook';
import { Empty, Spinner } from '../components/ui/primitives';
import { cx, date, money } from '../lib/format';
import type { Book, Order, OrderStatus } from '../lib/types';

const STEPS: { s: OrderStatus; label: string; icon: typeof Check }[] = [
  { s: 'confirmed', label: 'Confirmed', icon: Check },
  { s: 'processing', label: 'Packed', icon: Package },
  { s: 'shipped', label: 'Shipped', icon: Truck },
  { s: 'delivered', label: 'Delivered', icon: Home },
];

export function OrderTimeline({ order }: { order: Order }) {
  if (order.status === 'cancelled') return <p className="flex items-center gap-2 text-sm text-red-300"><XCircle size={16} /> This order was cancelled.</p>;
  if (order.status === 'pending') return <p className="flex items-center gap-2 text-sm text-amber-300"><Clock size={16} /> Awaiting payment.</p>;
  const idx = STEPS.findIndex((x) => x.s === order.status);
  return (
    <ol className="flex items-center">
      {STEPS.map((st, i) => (
        <li key={st.s} className="flex flex-1 items-center last:flex-none">
          <div className="flex flex-col items-center gap-2">
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.2 + i * 0.12 }} className={cx('grid h-10 w-10 place-items-center rounded-full border', i <= idx ? 'border-gold bg-gold text-ink' : 'border-white/15 text-smoke')}><st.icon size={16} /></motion.span>
            <span className={cx('text-[11px]', i <= idx ? 'text-ivory' : 'text-smoke')}>{st.label}</span>
          </div>
          {i < STEPS.length - 1 && <div className="mx-2 mb-6 h-0.5 flex-1 overflow-hidden rounded bg-white/10"><motion.div className="h-full bg-gold" initial={{ width: 0 }} animate={{ width: i < idx ? '100%' : '0%' }} transition={{ delay: 0.3 + i * 0.12, duration: 0.6 }} /></div>}
        </li>
      ))}
    </ol>
  );
}

export default function OrderPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const email = params.get('email') ?? undefined;
  const placed = params.get('placed') === '1';
  const { data: order, isLoading, error } = useQuery({ queryKey: ['order', id], queryFn: () => api.order(id!, email) });

  if (isLoading) return <div className="grid min-h-screen place-items-center"><Spinner className="h-8 w-8 text-gold" /></div>;
  if (error || !order) return <div className="section pt-40"><Empty icon={<Package size={32} />} title="Order not found" body="Sign in with the account used to place it, or check your confirmation email." action={<Link to="/login" className="btn btn-gold">Sign in</Link>} /></div>;

  return (
    <div className="section max-w-4xl pb-10 pt-32">
      {placed && (
        <div className="mb-12 text-center">
          <motion.div initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 12 }} className="mx-auto grid h-24 w-24 place-items-center rounded-full bg-gradient-to-br from-gold-soft to-gold-deep text-ink shadow-[0_20px_60px_-10px_rgba(212,175,55,.6)]">
            <PackageCheck size={40} />
          </motion.div>
          {Array.from({ length: 14 }, (_, i) => (
            <motion.span key={i} className="pointer-events-none absolute left-1/2 top-44 h-2 w-2 rounded-sm" style={{ background: i % 2 ? '#d4af37' : '#9b2f45' }}
              initial={{ x: 0, y: 0, opacity: 1 }} animate={{ x: Math.cos(i) * (120 + i * 10), y: Math.sin(i * 1.7) * 120 - 40, opacity: 0, rotate: 360 }} transition={{ duration: 1.4, ease: 'easeOut' }} />
          ))}
          <h1 className="mt-8 font-display text-5xl text-ivory sm:text-6xl">Thank you, {order.customer.name.split(' ')[0]}!</h1>
          <p className="mt-3 text-mist">Your order <b className="text-ivory">{order.id}</b> is confirmed. A receipt is on its way to {order.email}.</p>
        </div>
      )}
      {!placed && <h1 className="mb-8 font-display text-5xl">Order {order.id}</h1>}

      <div className="space-y-6">
        <section className="rounded-[28px] border border-white/10 bg-white/[0.02] p-6 sm:p-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2 text-sm"><span className="text-mist">Placed {date(order.createdAt)}</span><span className="rounded-full bg-gold/15 px-3 py-1 text-xs font-semibold capitalize text-gold-soft">{order.status}</span></div>
          <OrderTimeline order={order} />
        </section>
        <section className="grid gap-6 md:grid-cols-[1.4fr_1fr]">
          <div className="rounded-[28px] border border-white/10 bg-white/[0.02] p-6">
            <h2 className="mb-4 font-display text-2xl">Items</h2>
            <ul className="space-y-4">
              {order.items.map((i) => (
                <li key={i.bookId} className="flex items-center gap-4">
                  <span className="h-16 w-11 shrink-0 overflow-hidden rounded-[2px]"><CoverImage book={{ id: i.bookId, title: i.title, author: i.author, cover: i.cover, categoryId: '' } as unknown as Book} /></span>
                  <span className="min-w-0 flex-1"><Link to={`/book/${i.bookId}`} className="block truncate text-sm text-ivory hover:text-gold">{i.title}</Link><span className="text-xs text-mist">{i.author} · Qty {i.quantity}</span></span>
                  <span className="text-sm">{money(i.price * i.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-6 space-y-1.5 border-t border-white/10 pt-4 text-sm">
              <div className="flex justify-between text-mist"><dt>Subtotal</dt><dd>{money(order.subtotal)}</dd></div>
              {order.discount > 0 && <div className="flex justify-between text-gold-soft"><dt>Discount {order.coupon && `(${order.coupon})`}</dt><dd>− {money(order.discount)}</dd></div>}
              <div className="flex justify-between text-mist"><dt>Shipping</dt><dd>{order.shipping ? money(order.shipping) : 'Free'}</dd></div>
              <div className="flex justify-between pt-2 text-lg font-semibold"><dt>Total</dt><dd>{money(order.total)}</dd></div>
            </dl>
          </div>
          <div className="space-y-6">
            <div className="rounded-[28px] border border-white/10 bg-white/[0.02] p-6 text-sm">
              <h2 className="mb-3 font-display text-2xl">Delivering to</h2>
              <p className="text-ivory">{order.shippingAddress.fullName}</p>
              <p className="text-mist">{order.shippingAddress.line1}{order.shippingAddress.line2 && `, ${order.shippingAddress.line2}`}<br />{order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.postalCode}<br />{order.shippingAddress.country}</p>
              <p className="mt-2 text-mist">{order.customer.phone}</p>
            </div>
            <div className="rounded-[28px] border border-white/10 bg-white/[0.02] p-6 text-sm">
              <h2 className="mb-3 font-display text-2xl">Payment</h2>
              <p className="text-mist">{order.payment.method === 'cod' ? 'Cash on delivery' : 'Razorpay'} · <span className="capitalize text-ivory">{order.payment.status.replace('_', ' ')}</span></p>
              <p className="mt-1 text-mist capitalize">{order.shippingMethod} shipping</p>
            </div>
          </div>
        </section>
        <div className="flex flex-wrap justify-center gap-3 pt-4">
          <Link to="/shop" className="btn btn-gold">Continue shopping</Link>
          <Link to="/account/orders" className="btn btn-ghost">View all orders</Link>
        </div>
      </div>
    </div>
  );
}
