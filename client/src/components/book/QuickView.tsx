import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { BookOpen, Minus, Plus, ShoppingBag } from 'lucide-react';
import { useUi } from '../../store/ui';
import { Byline, Modal, Price, Rating } from '../ui/primitives';
import { CssBook } from './CssBook';
import { useAddToCart, WishButton } from './BookCard';
import { categoryName } from '../../lib/format';

export function QuickViewHost() {
  const book = useUi((s) => s.quickView);
  const close = useUi((s) => s.openQuickView);
  const openReader = useUi((s) => s.openReader);
  const addToCart = useAddToCart();
  const [qty, setQty] = useState(1);
  const [spin, setSpin] = useState(-30);

  return (
    <Modal open={!!book} onClose={() => { close(null); setQty(1); }} className="max-w-4xl" label="Quick view">
      {book && (
        <div className="grid gap-8 p-6 sm:p-10 md:grid-cols-[1fr_1.1fr]">
          <div className="relative flex min-h-[340px] items-center justify-center rounded-3xl bg-[radial-gradient(circle_at_50%_40%,rgba(212,175,55,.18),transparent_60%)] [perspective:1200px]">
            <motion.div
              drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.2}
              onDrag={(_, i) => setSpin((s) => s + i.delta.x * 0.8)}
              className="cursor-grab active:cursor-grabbing"
            >
              <CssBook book={book} width={190} rotateY={spin} style={{ transition: 'transform .1s' }} />
            </motion.div>
            <div className="absolute bottom-3 text-[10px] uppercase tracking-[0.3em] text-smoke">Drag to rotate</div>
          </div>
          <div className="flex flex-col">
            <p className="eyebrow">{categoryName(book.categoryId)}</p>
            <h2 className="mt-3 font-display text-4xl leading-tight text-ivory">{book.title}</h2>
            <p className="mt-1 text-sm text-mist">{book.subtitle && <span className="block text-gold-soft/90">{book.subtitle}</span>}<Byline book={book} /></p>
            <div className="mt-3 text-sm"><Rating book={book} /></div>
            <p className="mt-5 text-sm leading-relaxed text-mist">{book.description}</p>
            <dl className="mt-5 grid grid-cols-3 gap-3 text-xs">
              {[['Format', book.format], ['Pages', book.pages], ['Language', book.language]].map(([k, v]) => (
                <div key={k as string} className="rounded-2xl border border-white/10 bg-white/[0.03] p-3"><dt className="text-smoke">{k}</dt><dd className="mt-1 font-semibold text-ivory">{v}</dd></div>
              ))}
            </dl>
            <Price book={book} large className="mt-6" />
            <p className={`mt-1 text-xs ${book.stock > 10 ? 'text-emerald-400' : book.stock > 0 ? 'text-amber-400' : 'text-red-400'}`}>
              {book.stock > 10 ? 'In stock' : book.stock > 0 ? `Only ${book.stock} left` : 'Out of stock'}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div className="flex items-center rounded-full border border-white/10 bg-white/5">
                <button className="grid h-11 w-11 place-items-center" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity"><Minus size={14} /></button>
                <span className="w-8 text-center font-semibold">{qty}</span>
                <button className="grid h-11 w-11 place-items-center" onClick={() => setQty((q) => Math.min(book.stock || 1, q + 1))} aria-label="Increase quantity"><Plus size={14} /></button>
              </div>
              <button className="btn btn-gold flex-1" disabled={book.stock <= 0} onClick={() => { addToCart(book, qty); close(null); }}><ShoppingBag size={16} /> Add to cart</button>
              <WishButton book={book} className="h-11 w-11" />
            </div>
            <div className="mt-4 flex gap-3 text-sm">
              <button className="btn btn-ghost flex-1" onClick={() => openReader(book)}><BookOpen size={16} /> Read preview</button>
              <Link to={`/book/${book.slug}`} onClick={() => close(null)} className="btn btn-ghost flex-1">Full details</Link>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
