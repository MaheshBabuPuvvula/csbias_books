import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { BadgePercent, Check, CreditCard, Lock, ShieldCheck, ShoppingBag, Truck, Wallet, X, Zap } from 'lucide-react';
import { api } from '../lib/api';
import { cartTotals, useCart } from '../store/cart';
import { useAuth } from '../store/auth';
import { useShippingConfig } from '../hooks/queries';
import { CoverImage } from '../components/book/CssBook';
import { Empty, Modal, Spinner } from '../components/ui/primitives';
import { cx, money } from '../lib/format';
import { toast } from '../store/ui';
import type { Address, Order } from '../lib/types';

const STATES = ['Andhra Pradesh', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Punjab', 'Rajasthan', 'Tamil Nadu', 'Telangana', 'Uttar Pradesh', 'West Bengal', 'Other'];

type Form = { name: string; email: string; phone: string } & Omit<Address, 'id'> & { save: boolean; notes: string };

declare global { interface Window { Razorpay?: new (o: Record<string, unknown>) => { open: () => void; on: (e: string, cb: (r: unknown) => void) => void } } }

function loadRazorpay() {
  return new Promise<boolean>((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

export default function Checkout() {
  const { lines, coupon, setCoupon, shippingMethod, setShipping, clear } = useCart();
  const user = useAuth((s) => s.user);
  const { data: cfg } = useShippingConfig();
  const t = cartTotals(lines, coupon, shippingMethod, cfg);
  const navigate = useNavigate();
  const { data: payCfg } = useQuery({ queryKey: ['paycfg'], queryFn: api.paymentConfig });
  const [payment, setPayment] = useState<'razorpay' | 'cod'>('razorpay');
  const [code, setCode] = useState('');
  const [codeState, setCodeState] = useState<{ loading?: boolean; error?: string }>({});
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [testPay, setTestPay] = useState<{ order: Order; rzp: string } | null>(null);
  const defaultAddr = user?.addresses?.find((a) => a.isDefault) ?? user?.addresses?.[0];
  const [form, setForm] = useState<Form>({
    name: user?.name ?? '', email: user?.email ?? '', phone: user?.phone ?? '',
    fullName: defaultAddr?.fullName ?? user?.name ?? '', line1: defaultAddr?.line1 ?? '', line2: defaultAddr?.line2 ?? '', city: defaultAddr?.city ?? '',
    state: defaultAddr?.state ?? '', postalCode: defaultAddr?.postalCode ?? '', country: defaultAddr?.country ?? 'India', label: 'Home', save: true, notes: '',
  });
  const [addrId, setAddrId] = useState(defaultAddr?.id ?? 'new');

  useEffect(() => { if (user && !form.email) setForm((f) => ({ ...f, name: user.name, email: user.email, phone: user.phone ?? '' })); }, [user]); // eslint-disable-line

  const up = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setForm({ ...form, [k]: e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value });
    setErrors({ ...errors, [k]: undefined });
  };

  const pickAddress = (a: Address | null) => {
    setAddrId(a?.id ?? 'new');
    if (a) setForm({ ...form, fullName: a.fullName, phone: form.phone || a.phone, line1: a.line1, line2: a.line2 ?? '', city: a.city, state: a.state, postalCode: a.postalCode, country: a.country, save: false });
    else setForm({ ...form, line1: '', line2: '', city: '', state: '', postalCode: '', save: true });
  };

  const validate = () => {
    const e: typeof errors = {};
    if (form.name.trim().length < 2) e.name = 'Please enter your name';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email)) e.email = 'Enter a valid email';
    if (!/^[0-9+\-\s]{7,15}$/.test(form.phone)) e.phone = 'Enter a valid phone number';
    if (!form.line1.trim()) e.line1 = 'Address is required';
    if (!form.city.trim()) e.city = 'City is required';
    if (!form.state.trim()) e.state = 'State is required';
    if (!/^[A-Za-z0-9\s-]{4,10}$/.test(form.postalCode)) e.postalCode = 'Enter a valid postal code';
    if (!form.country.trim()) e.country = 'Country is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const applyCode = async () => {
    if (!code.trim()) return;
    setCodeState({ loading: true });
    try { const c = await api.validateCoupon(code, t.subtotal); setCoupon(c); setCode(''); setCodeState({}); toast('Coupon applied', c.description); }
    catch (e) { setCodeState({ error: (e as Error).message }); }
  };

  const finish = (order: Order) => {
    clear();
    navigate(`/order/${order.id}?email=${encodeURIComponent(order.email)}&placed=1`);
  };

  const placeOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) { toast('Please check your details', 'Some fields need attention.', 'error'); document.querySelector('[aria-invalid="true"]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    setSubmitting(true);
    try {
      const order = await api.createOrder({
        items: lines.map((l) => ({ bookId: l.book.id, quantity: l.quantity })),
        customer: { name: form.name, email: form.email, phone: form.phone },
        shippingAddress: { label: form.label, fullName: form.fullName || form.name, phone: form.phone, line1: form.line1, line2: form.line2, city: form.city, state: form.state, postalCode: form.postalCode, country: form.country, save: user ? form.save && addrId === 'new' : false },
        shippingMethod, couponCode: coupon?.code, paymentMethod: payment, notes: form.notes,
      });
      if (payment === 'cod') return finish(order);
      const rzp = await api.razorpayOrder(order.id);
      if (rzp.mode === 'test' || !rzp.keyId) { setTestPay({ order, rzp: rzp.razorpayOrderId }); return; }
      if (!(await loadRazorpay()) || !window.Razorpay) throw new Error('Could not load Razorpay checkout. Check your connection.');
      const r = new window.Razorpay({
        key: rzp.keyId, amount: rzp.amount, currency: rzp.currency, order_id: rzp.razorpayOrderId,
        name: 'CSB IAS Academy', description: `Order ${order.id}`, prefill: { name: form.name, email: form.email, contact: form.phone },
        theme: { color: '#d4af37' },
        handler: async (resp: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          try { finish(await api.verifyPayment({ orderId: order.id, ...resp })); } catch (err) { toast('Payment verification failed', (err as Error).message, 'error'); }
        },
        modal: { ondismiss: () => { setSubmitting(false); toast('Payment cancelled', 'Your order is saved — you can retry anytime.', 'info'); } },
      });
      r.open();
    } catch (err) {
      toast('Could not place order', (err as Error).message, 'error');
      setSubmitting(false);
    }
  };

  const confirmTestPayment = async () => {
    if (!testPay) return;
    try {
      finish(await api.verifyPayment({ orderId: testPay.order.id, razorpay_order_id: testPay.rzp, razorpay_payment_id: `pay_test_${Date.now()}`, razorpay_signature: 'test_signature' }));
    } catch (e) { toast('Payment failed', (e as Error).message, 'error'); }
  };

  if (!lines.length && !testPay) {
    return <div className="section pt-40"><Empty icon={<ShoppingBag size={32} />} title="Nothing to check out yet" body="Your bag is empty. Let's find something wonderful to read." action={<Link to="/shop" className="btn btn-gold">Explore books</Link>} /></div>;
  }

  const field = (k: keyof Form, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className={props.className}>
      <label htmlFor={`f-${k}`} className="label">{label}</label>
      <input id={`f-${k}`} className={cx('input', errors[k] && 'border-red-400/70')} value={String(form[k] ?? '')} onChange={up(k)} aria-invalid={!!errors[k]} {...props} />
      {errors[k] && <p className="mt-1 text-xs text-red-300">{errors[k]}</p>}
    </div>
  );

  return (
    <div className="section pb-10 pt-32">
      <p className="eyebrow mb-3 flex items-center gap-2"><Lock size={12} /> Secure checkout</p>
      <h1 className="font-display text-5xl text-ivory sm:text-6xl">Checkout</h1>
      <ol className="mt-6 flex flex-wrap items-center gap-3 text-xs text-mist" aria-label="Checkout steps">
        {['Bag', 'Details', 'Payment', 'Done'].map((s, i) => (
          <li key={s} className="flex items-center gap-3"><span className={cx('grid h-6 w-6 place-items-center rounded-full text-[10px] font-bold', i <= 2 ? 'bg-gold text-ink' : 'bg-white/10')}>{i < 1 ? <Check size={12} /> : i + 1}</span>{s}{i < 3 && <span className="h-px w-6 bg-white/20" />}</li>
        ))}
      </ol>

      <form onSubmit={placeOrder} noValidate className="mt-10 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-8">
          <Card title="Contact information" step={1} aside={!user && <span className="text-xs text-mist">Have an account? <Link to="/login?next=/checkout" className="text-gold underline">Sign in</Link></span>}>
            <div className="grid gap-4 sm:grid-cols-2">
              {field('name', 'Full name', { autoComplete: 'name', className: 'sm:col-span-2' })}
              {field('email', 'Email', { type: 'email', autoComplete: 'email' })}
              {field('phone', 'Phone number', { type: 'tel', autoComplete: 'tel', inputMode: 'tel' })}
            </div>
          </Card>

          <Card title="Shipping address" step={2}>
            {!!user?.addresses?.length && (
              <div className="mb-5 grid gap-3 sm:grid-cols-2">
                {user.addresses.map((a) => (
                  <button type="button" key={a.id} onClick={() => pickAddress(a)} className={cx('rounded-2xl border p-4 text-left text-sm transition', addrId === a.id ? 'border-gold bg-gold/10' : 'border-white/10 hover:border-white/25')}>
                    <p className="font-semibold text-ivory">{a.label || 'Address'}{a.isDefault && <span className="ml-2 text-[10px] text-gold">DEFAULT</span>}</p>
                    <p className="mt-1 text-xs text-mist">{a.line1}, {a.city}, {a.state} {a.postalCode}</p>
                  </button>
                ))}
                <button type="button" onClick={() => pickAddress(null)} className={cx('rounded-2xl border border-dashed p-4 text-sm transition', addrId === 'new' ? 'border-gold text-ivory' : 'border-white/20 text-mist')}>+ New address</button>
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              {field('line1', 'Address line 1', { autoComplete: 'address-line1', className: 'sm:col-span-2', placeholder: 'House no., street' })}
              {field('line2', 'Address line 2 (optional)', { autoComplete: 'address-line2', className: 'sm:col-span-2', placeholder: 'Area, landmark' })}
              {field('city', 'City', { autoComplete: 'address-level2' })}
              <div>
                <label htmlFor="f-state" className="label">State</label>
                <select id="f-state" className={cx('input', errors.state && 'border-red-400/70')} value={form.state} onChange={up('state')} aria-invalid={!!errors.state}>
                  <option value="" className="bg-night">Select state</option>
                  {STATES.map((s) => <option key={s} className="bg-night">{s}</option>)}
                </select>
                {errors.state && <p className="mt-1 text-xs text-red-300">{errors.state}</p>}
              </div>
              {field('postalCode', 'Postal code', { autoComplete: 'postal-code', inputMode: 'numeric' })}
              {field('country', 'Country', { autoComplete: 'country-name' })}
            </div>
            {user && addrId === 'new' && (
              <label className="mt-4 flex items-center gap-2 text-sm text-mist"><input type="checkbox" checked={form.save} onChange={up('save')} className="accent-[#d4af37]" /> Save this address to my account</label>
            )}
          </Card>

          <Card title="Delivery" step={3}>
            <div className="grid gap-3 sm:grid-cols-2">
              {([
                ['standard', 'Standard delivery', '3–5 business days', t.subtotal - t.discount >= (cfg?.freeThreshold ?? 999) || coupon?.type === 'shipping' ? 'Free' : money(cfg?.standard ?? 79), Truck],
                ['express', 'Express delivery', '1–2 business days', money(shippingMethod === 'express' ? t.shipping : (cfg?.express ?? 149)), Zap],
              ] as const).map(([v, label, eta, price, Icon]) => (
                <button type="button" key={v} onClick={() => setShipping(v)} className={cx('flex items-start gap-3 rounded-2xl border p-4 text-left transition', shippingMethod === v ? 'border-gold bg-gold/10' : 'border-white/10 hover:border-white/25')}>
                  <Icon size={18} className="mt-0.5 text-gold" />
                  <span className="flex-1"><span className="block text-sm font-semibold text-ivory">{label}</span><span className="text-xs text-mist">{eta}</span></span>
                  <span className="text-sm font-semibold">{price}</span>
                </button>
              ))}
            </div>
          </Card>

          <Card title="Payment" step={4}>
            <div className="grid gap-3 sm:grid-cols-2">
              <PayOption active={payment === 'razorpay'} onClick={() => setPayment('razorpay')} icon={<CreditCard size={18} />} title="Pay online" sub="UPI, cards, netbanking, wallets via Razorpay" />
              <PayOption active={payment === 'cod'} onClick={() => setPayment('cod')} icon={<Wallet size={18} />} title="Cash on delivery" sub="Pay when your books arrive" />
            </div>
            {payment === 'razorpay' && payCfg?.mode === 'test' && (
              <p className="mt-4 rounded-xl border border-amber-400/20 bg-amber-400/5 p-3 text-xs text-amber-200/90">Test mode: Razorpay keys are not configured on the server, so a simulated payment screen will be shown. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to enable live payments.</p>
            )}
            <label htmlFor="f-notes" className="label mt-5">Order notes (optional)</label>
            <textarea id="f-notes" className="input min-h-20" value={form.notes} onChange={up('notes')} placeholder="Gift message, delivery instructions…" />
          </Card>
        </div>

        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-[32px] border border-white/10 bg-white/[0.03] p-6">
            <h2 className="font-display text-3xl">Order summary</h2>
            <ul className="mt-5 max-h-72 space-y-4 overflow-y-auto pr-1" data-lenis-prevent>
              {lines.map(({ book, quantity }) => (
                <li key={book.id} className="flex items-center gap-4">
                  <span className="relative h-16 w-11 shrink-0 overflow-hidden rounded-[2px] shadow"><CoverImage book={book} /></span>
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm text-ivory">{book.title}</span><span className="text-xs text-mist">Qty {quantity}</span></span>
                  <span className="text-sm">{money((book.discountPrice ?? book.price) * quantity)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-6">
              {coupon ? (
                <div className="flex items-center justify-between rounded-2xl border border-gold/30 bg-gold/10 px-4 py-3 text-sm">
                  <span className="flex items-center gap-2 text-gold-soft"><BadgePercent size={16} /> {coupon.code} <span className="text-xs text-mist">{coupon.description}</span></span>
                  <button type="button" onClick={() => setCoupon(null)} aria-label="Remove coupon"><X size={15} /></button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input className="input h-11 uppercase" placeholder="Coupon code" value={code} onChange={(e) => { setCode(e.target.value); setCodeState({}); }} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), applyCode())} aria-label="Coupon code" />
                  <button type="button" onClick={applyCode} className="btn btn-ghost h-11 shrink-0">{codeState.loading ? <Spinner /> : 'Apply'}</button>
                </div>
              )}
              {codeState.error && <p className="mt-2 text-xs text-red-300">{codeState.error}</p>}
              {!coupon && <p className="mt-2 text-[11px] text-smoke">Try WELCOME10 or FREESHIP</p>}
            </div>
            <dl className="mt-6 space-y-2 text-sm">
              <Line k="Subtotal (MRP)" v={money(t.mrp)} />
              {t.savings > 0 && <Line k="Book discounts" v={`− ${money(t.savings)}`} accent />}
              {t.discount > 0 && <Line k={`Coupon (${coupon?.code})`} v={`− ${money(t.discount)}`} accent />}
              <Line k="Shipping" v={t.shipping ? money(t.shipping) : 'Free'} />
              <div className="gold-rule !my-4" />
              <div className="flex items-end justify-between"><dt className="font-semibold">Total</dt><dd className="font-serif text-3xl">{money(t.total)}</dd></div>
            </dl>
            <motion.button whileTap={{ scale: 0.98 }} className="btn btn-gold mt-6 w-full py-4 text-base" disabled={submitting}>
              {submitting ? <Spinner /> : <><Lock size={16} /> {payment === 'cod' ? 'Place order' : `Pay ${money(t.total)}`}</>}
            </motion.button>
            <p className="mt-4 flex items-center justify-center gap-2 text-xs text-smoke"><ShieldCheck size={14} /> 256-bit SSL · Powered by Razorpay</p>
          </div>
        </aside>
      </form>

      <Modal open={!!testPay} onClose={() => { setTestPay(null); setSubmitting(false); }} className="max-w-md" label="Test payment">
        {testPay && (
          <div className="p-8 text-center">
            <div className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-[#0b72e7]/20 text-[#5aa4ff]"><CreditCard /></div>
            <p className="eyebrow">Razorpay · Test mode</p>
            <h3 className="mt-2 font-display text-3xl">Simulated payment</h3>
            <p className="mt-2 text-sm text-mist">Order {testPay.order.id}</p>
            <p className="mt-6 font-serif text-4xl">{money(testPay.order.total)}</p>
            <button onClick={confirmTestPayment} className="btn btn-gold mt-8 w-full py-4">Pay {money(testPay.order.total)}</button>
            <button onClick={() => { setTestPay(null); setSubmitting(false); }} className="mt-3 text-xs text-mist hover:text-ivory">Cancel</button>
          </div>
        )}
      </Modal>
    </div>
  );
}

function Card({ title, step, children, aside }: { title: string; step: number; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: step * 0.06 }} className="rounded-[28px] border border-white/[0.08] bg-white/[0.02] p-6 sm:p-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-3 font-display text-2xl text-ivory"><span className="grid h-8 w-8 place-items-center rounded-full border border-gold/40 font-sans text-xs text-gold">{step}</span>{title}</h2>
        {aside}
      </div>
      {children}
    </motion.section>
  );
}

function PayOption({ active, onClick, icon, title, sub }: { active: boolean; onClick: () => void; icon: React.ReactNode; title: string; sub: string }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className={cx('relative flex items-start gap-3 rounded-2xl border p-4 text-left transition', active ? 'border-gold bg-gold/10' : 'border-white/10 hover:border-white/25')}>
      <span className="mt-0.5 text-gold">{icon}</span>
      <span><span className="block text-sm font-semibold text-ivory">{title}</span><span className="text-xs text-mist">{sub}</span></span>
      <AnimatePresence>{active && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="absolute right-3 top-3 grid h-5 w-5 place-items-center rounded-full bg-gold text-ink"><Check size={12} /></motion.span>}</AnimatePresence>
    </button>
  );
}

function Line({ k, v, accent }: { k: string; v: string; accent?: boolean }) {
  return <div className="flex justify-between"><dt className="text-mist">{k}</dt><dd className={accent ? 'text-gold-soft' : ''}>{v}</dd></div>;
}
