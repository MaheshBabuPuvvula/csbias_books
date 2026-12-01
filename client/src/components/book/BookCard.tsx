import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { Eye, Heart, ShoppingBag, Check } from 'lucide-react';
import type { Book } from '../../lib/types';
import { CssBook } from './CssBook';
import { Byline, Price, Rating } from '../ui/primitives';
import { categoryName, cx } from '../../lib/format';
import { useCart } from '../../store/cart';
import { useWishlist } from '../../store/wishlist';
import { toast, useUi } from '../../store/ui';

export function useAddToCart() {
  const add = useCart((s) => s.add);
  return (book: Book, qty = 1) => {
    if (book.stock <= 0) return toast('Out of stock', `${book.title} will be back soon.`, 'error');
    add(book, qty);
  };
}

export function WishButton({ book, className }: { book: Book; className?: string }) {
  const on = useWishlist((s) => s.ids.includes(book.id));
  const toggle = useWishlist((s) => s.toggle);
  return (
    <motion.button
      whileTap={{ scale: 0.85 }}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); const added = toggle(book.id); toast(added ? 'Saved to wishlist' : 'Removed from wishlist', book.title, 'info'); }}
      aria-label={on ? 'Remove from wishlist' : 'Add to wishlist'}
      aria-pressed={on}
      className={cx('grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-ink/60 backdrop-blur transition hover:border-gold/60', on ? 'text-burgundy-2' : 'text-ivory', className)}
    >
      <Heart size={16} fill={on ? 'currentColor' : 'none'} />
    </motion.button>
  );
}

/** Premium product card with a 3D book that tilts toward the cursor. */
export function BookCard({ book, index = 0, layout = 'grid' }: { book: Book; index?: number; layout?: 'grid' | 'list' }) {
  const ref = useRef<HTMLDivElement>(null);
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const sx = useSpring(mx, { stiffness: 160, damping: 18 });
  const sy = useSpring(my, { stiffness: 160, damping: 18 });
  const rotateY = useTransform(sx, [0, 1], [-38, -4]);
  const rotateX = useTransform(sy, [0, 1], [10, -10]);
  const glowX = useTransform(sx, [0, 1], ['0%', '100%']);
  const glow = useTransform(glowX, (x) => `radial-gradient(400px circle at ${x} 30%, rgba(212,175,55,.14), transparent 60%)`);
  const addToCart = useAddToCart();
  const inCart = useCart((s) => s.lines.some((l) => l.book.id === book.id));
  const openQuickView = useUi((s) => s.openQuickView);

  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width);
    my.set((e.clientY - r.top) / r.height);
  };
  const onLeave = () => { mx.set(0.5); my.set(0.5); };

  const actions = (
    <div className="flex items-center gap-2">
      <motion.button
        whileTap={{ scale: 0.94 }}
        onClick={(e) => { e.preventDefault(); addToCart(book); }}
        disabled={book.stock <= 0}
        className={cx('btn flex-1 px-4 py-2.5 text-xs', inCart ? 'btn-ghost' : 'btn-gold')}
      >
        {inCart ? <Check size={14} /> : <ShoppingBag size={14} />}
        {book.stock <= 0 ? 'Sold out' : inCart ? 'In cart' : 'Add to cart'}
      </motion.button>
      <button onClick={(e) => { e.preventDefault(); openQuickView(book); }} aria-label={`Quick view ${book.title}`} className="grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-white/5 text-ivory transition hover:border-gold/60 hover:text-gold">
        <Eye size={16} />
      </button>
    </div>
  );

  if (layout === 'list') {
    return (
      <motion.article
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index, 10) * 0.04 }}
        className="glass group flex gap-5 rounded-3xl p-4 sm:gap-8 sm:p-6"
      >
        <Link to={`/book/${book.slug}`} className="shrink-0 [perspective:900px]" ref={ref as never} onPointerMove={onMove} onPointerLeave={onLeave}>
          <CssBook book={book} width={110} rotateY={rotateY} rotateX={rotateX} />
        </Link>
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="eyebrow text-[10px]">{categoryName(book.categoryId)}</p>
          <Link to={`/book/${book.slug}`}><h3 className="mt-1 font-display text-2xl leading-tight text-ivory transition hover:text-gold-soft sm:text-3xl">{book.title}</h3></Link>
          <p className="text-sm text-mist"><Byline book={book} /></p>
          <div className="mt-2 text-xs"><Rating book={book} size={12} /></div>
          <p className="mt-3 line-clamp-2 hidden text-sm text-mist/80 sm:block">{book.description}</p>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
            <Price book={book} />
            <div className="flex items-center gap-2"><WishButton book={book} />{actions}</div>
          </div>
        </div>
      </motion.article>
    );
  }

  return (
    <motion.article
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-5% 0px' }}
      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: (index % 4) * 0.08 }}
      whileHover={{ y: -8 }}
      className="group relative flex flex-col rounded-[28px] border border-white/[0.07] bg-gradient-to-b from-white/[0.06] to-white/[0.015] p-4 transition-colors duration-500 hover:border-gold/30 sm:p-5"
    >
      <motion.div className="pointer-events-none absolute inset-0 rounded-[28px] opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{ background: glow }} />
      <div className="absolute left-4 top-4 z-10 flex flex-col gap-1.5 sm:left-5 sm:top-5">
        {book.isBestseller && <span className="rounded-full bg-gold px-2.5 py-1 text-[9px] font-bold uppercase tracking-widest text-ink">Bestseller</span>}
        {book.isNew && <span className="rounded-full bg-ivory px-2.5 py-1 text-[9px] font-bold uppercase tracking-widest text-ink">New</span>}
      </div>
      <WishButton book={book} className="absolute right-4 top-4 z-10 sm:right-5 sm:top-5" />

      <Link to={`/book/${book.slug}`} className="relative flex h-[250px] items-center justify-center [perspective:1100px] sm:h-[290px]" aria-label={`${book.title} details`}>
        <div className="absolute bottom-3 h-6 w-32 rounded-[50%] bg-black/60 blur-xl transition-all duration-500 group-hover:w-40 group-hover:bg-black/70" />
        <motion.div style={{ z: 0 }} className="transition-transform duration-500 group-hover:-translate-y-2">
          <CssBook book={book} width={148} rotateY={rotateY} rotateX={rotateX} />
        </motion.div>
      </Link>

      <div className="relative mt-4 flex flex-1 flex-col">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-[10px] font-semibold uppercase tracking-[0.22em] text-gold/90">{categoryName(book.categoryId)}</p>
          <Rating book={book} size={11} compact className="shrink-0 text-xs" />
        </div>
        <Link to={`/book/${book.slug}`}>
          <h3 className="mt-2 line-clamp-2 font-display text-[22px] font-medium leading-[1.1] text-ivory transition group-hover:text-gold-soft">{book.title}</h3>
        </Link>
        <p className="mt-1 text-xs leading-snug text-mist"><Byline book={book} /></p>
        <div className="mt-auto pt-4">
          <Price book={book} className="mb-3" />
          {actions}
        </div>
      </div>
    </motion.article>
  );
}
