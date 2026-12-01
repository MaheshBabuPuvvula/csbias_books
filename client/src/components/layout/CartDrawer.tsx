import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, ShoppingBag, Trash2, Truck, X, ArrowRight } from 'lucide-react';
import { cartTotals, useCart } from '../../store/cart';
import { useShippingConfig } from '../../hooks/queries';
import { CoverImage } from '../book/CssBook';
import { money } from '../../lib/format';
import { lockScroll, unlockScroll } from './smoothScroll';
import { Empty } from '../ui/primitives';

export function CartDrawer() {
  const { lines, open, setOpen, setQty, remove, coupon, shippingMethod } = useCart();
  const { data: cfg } = useShippingConfig();
  const t = cartTotals(lines, coupon, shippingMethod, cfg);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    lockScroll();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => { unlockScroll(); window.removeEventListener('keydown', onKey); };
  }, [open, setOpen]);

  const freePct = cfg ? Math.min(100, ((cfg.freeThreshold - t.toFree) / cfg.freeThreshold) * 100) : 0;

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[70]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div className="absolute inset-0 bg-ink/70 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <motion.aside
            role="dialog" aria-modal="true" aria-label="Shopping cart"
            className="absolute bottom-0 right-0 top-0 flex w-full max-w-md flex-col border-l border-white/10 bg-night/95 shadow-2xl backdrop-blur-2xl"
            initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 260, damping: 32 }}
            data-lenis-prevent
          >
            <header className="flex items-center justify-between border-b border-white/10 px-6 py-5">
              <div>
                <p className="eyebrow">Your bag</p>
                <h2 className="font-display text-3xl text-ivory">{t.count} {t.count === 1 ? 'book' : 'books'}</h2>
              </div>
              <button onClick={() => setOpen(false)} className="grid h-10 w-10 place-items-center rounded-full bg-white/5 hover:bg-white/10" aria-label="Close cart"><X size={18} /></button>
            </header>

            {lines.length === 0 ? (
              <div className="flex flex-1 items-center justify-center">
                <Empty
                  icon={<ShoppingBag size={34} />}
                  title="Your bag is empty"
                  body="Every great library begins with a single book. Let's find yours."
                  action={<button className="btn btn-gold" onClick={() => { setOpen(false); navigate('/shop'); }}>Explore books <ArrowRight size={16} /></button>}
                />
              </div>
            ) : (
              <>
                {cfg && (
                  <div className="border-b border-white/10 px-6 py-4">
                    <p className="flex items-center gap-2 text-xs text-mist">
                      <Truck size={14} className="text-gold" />
                      {t.toFree > 0 ? <>Add <b className="text-ivory">{money(t.toFree)}</b> more for free delivery</> : <span className="text-gold-soft">You've unlocked free standard delivery</span>}
                    </p>
                    <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10"><motion.div className="h-full bg-gradient-to-r from-gold-deep to-gold-soft" initial={{ width: 0 }} animate={{ width: `${freePct}%` }} transition={{ duration: 0.8 }} /></div>
                  </div>
                )}
                <ul className="flex-1 space-y-3 overflow-y-auto px-6 py-5">
                  <AnimatePresence initial={false}>
                    {lines.map(({ book, quantity }) => (
                      <motion.li key={book.id} layout initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 80, height: 0, marginTop: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                        className="flex gap-4 rounded-2xl border border-white/[0.07] bg-white/[0.03] p-3">
                        <Link to={`/book/${book.slug}`} onClick={() => setOpen(false)} className="h-24 w-16 shrink-0 overflow-hidden rounded-[3px] shadow-lg"><CoverImage book={book} /></Link>
                        <div className="flex min-w-0 flex-1 flex-col">
                          <p className="truncate font-display text-lg leading-tight text-ivory">{book.title}</p>
                          <p className="truncate text-xs text-mist">{book.author}</p>
                          <div className="mt-auto flex items-center justify-between">
                            <div className="flex items-center rounded-full border border-white/10">
                              <button className="grid h-8 w-8 place-items-center text-mist hover:text-ivory" onClick={() => setQty(book.id, quantity - 1)} aria-label="Decrease"><Minus size={12} /></button>
                              <span className="w-6 text-center text-sm">{quantity}</span>
                              <button className="grid h-8 w-8 place-items-center text-mist hover:text-ivory" onClick={() => setQty(book.id, quantity + 1)} aria-label="Increase"><Plus size={12} /></button>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-semibold">{money((book.discountPrice ?? book.price) * quantity)}</p>
                              {book.discountPrice != null && <p className="text-[11px] text-smoke line-through">{money(book.price * quantity)}</p>}
                            </div>
                          </div>
                        </div>
                        <button onClick={() => remove(book.id)} className="self-start p-1 text-smoke transition hover:text-burgundy-2" aria-label={`Remove ${book.title}`}><Trash2 size={15} /></button>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
                <footer className="space-y-2 border-t border-white/10 px-6 py-5 text-sm">
                  <Row label="Subtotal" value={money(t.subtotal)} />
                  {t.savings > 0 && <Row label="You save" value={`− ${money(t.savings)}`} accent />}
                  {t.discount > 0 && <Row label={`Coupon ${coupon?.code}`} value={`− ${money(t.discount)}`} accent />}
                  <Row label="Shipping" value={t.shipping ? money(t.shipping) : 'Free'} />
                  <div className="gold-rule my-3" />
                  <Row label="Total" value={money(t.total)} big />
                  <button className="btn btn-gold mt-4 w-full py-4" onClick={() => { setOpen(false); navigate('/checkout'); }}>Proceed to checkout <ArrowRight size={16} /></button>
                  <button className="w-full py-2 text-center text-xs text-mist hover:text-ivory" onClick={() => setOpen(false)}>Continue shopping</button>
                </footer>
              </>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Row({ label, value, accent, big }: { label: string; value: string; accent?: boolean; big?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className={big ? 'font-semibold text-ivory' : 'text-mist'}>{label}</span>
      <span className={big ? 'font-serif text-2xl text-ivory' : accent ? 'text-gold-soft' : 'text-ivory'}>{value}</span>
    </div>
  );
}
