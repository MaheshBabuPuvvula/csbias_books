import { forwardRef, useEffect, useRef, type ReactNode, type ButtonHTMLAttributes } from 'react';
import { createPortal } from 'react-dom';
import { motion, useMotionValue, useSpring, AnimatePresence, useInView } from 'framer-motion';
import { Star, X } from 'lucide-react';
import { cx, money, discountPct } from '../../lib/format';
import { lockScroll, unlockScroll } from '../layout/smoothScroll';

export function Stars({ value, size = 14, className }: { value: number; size?: number; className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-0.5', className)} aria-label={`Rated ${value} out of 5`}>
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = Math.max(0, Math.min(1, value - i));
        return (
          <span key={i} className="relative inline-block" style={{ width: size, height: size }}>
            <Star size={size} className="absolute inset-0 text-white/15" fill="currentColor" strokeWidth={0} />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star size={size} className="text-gold" fill="currentColor" strokeWidth={0} />
            </span>
          </span>
        );
      })}
    </span>
  );
}

export function Price({ book, className, large }: { book: { price: number; discountPrice: number | null }; className?: string; large?: boolean }) {
  const pct = discountPct(book);
  return (
    <span className={cx('inline-flex items-baseline gap-2', className)}>
      <span className={cx('font-semibold text-ivory', large ? 'text-3xl font-serif' : 'text-base')}>{money(book.discountPrice ?? book.price)}</span>
      {pct > 0 && (
        <>
          <span className={cx('text-mist line-through', large ? 'text-lg' : 'text-xs')}>{money(book.price)}</span>
          <span className={cx('rounded-full bg-burgundy/80 px-2 py-0.5 font-semibold text-ivory', large ? 'text-xs' : 'text-[10px]')}>-{pct}%</span>
        </>
      )}
    </span>
  );
}

/** A button that is gently attracted toward the cursor. */
export const Magnetic = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { strength?: number; as?: 'button' }>(
  function Magnetic({ strength = 0.3, className, children, ...props }, _ref) {
    const ref = useRef<HTMLButtonElement>(null);
    const x = useSpring(useMotionValue(0), { stiffness: 220, damping: 15, mass: 0.4 });
    const y = useSpring(useMotionValue(0), { stiffness: 220, damping: 15, mass: 0.4 });
    return (
      <motion.button
        ref={ref}
        style={{ x, y }}
        onPointerMove={(e) => {
          if (e.pointerType !== 'mouse' || !ref.current) return;
          const r = ref.current.getBoundingClientRect();
          x.set((e.clientX - r.left - r.width / 2) * strength);
          y.set((e.clientY - r.top - r.height / 2) * strength);
        }}
        onPointerLeave={() => { x.set(0); y.set(0); }}
        whileTap={{ scale: 0.96 }}
        className={className}
        {...(props as object)}
      >
        {children}
      </motion.button>
    );
  },
);

/** Staggered word-by-word reveal for headlines. */
export function RevealText({ text, className, delay = 0, as: Tag = 'h2', once = true }: { text: string; className?: string; delay?: number; as?: 'h1' | 'h2' | 'h3' | 'p'; once?: boolean }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const inView = useInView(ref, { once, margin: '-10% 0px' });
  const words = text.split(' ');
  const MotionTag = motion[Tag];
  return (
    <MotionTag ref={ref} className={className} aria-label={text}>
      {words.map((w, i) => (
        <span key={i} className="inline-block overflow-hidden pb-[0.12em] align-bottom" aria-hidden>
          <motion.span
            className="inline-block will-change-transform"
            initial={{ y: '110%', rotate: 4, opacity: 0 }}
            animate={inView ? { y: '0%', rotate: 0, opacity: 1 } : {}}
            transition={{ duration: 1, ease: [0.22, 1, 0.36, 1], delay: delay + i * 0.06 }}
          >
            {w}{i < words.length - 1 ? ' ' : ''}
          </motion.span>
        </span>
      ))}
    </MotionTag>
  );
}

export function FadeIn({ children, className, delay = 0, y = 30 }: { children: ReactNode; className?: string; delay?: number; y?: number }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-8% 0px' }}
      transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay }}
    >
      {children}
    </motion.div>
  );
}

export function SectionHeading({ eyebrow, title, sub, align = 'left', action }: { eyebrow: string; title: string; sub?: string; align?: 'left' | 'center'; action?: ReactNode }) {
  return (
    <div className={cx('mb-10 flex flex-col gap-5 md:mb-14', align === 'center' ? 'items-center text-center' : 'md:flex-row md:items-end md:justify-between')}>
      <div className={cx('max-w-2xl', align === 'center' && 'mx-auto')}>
        <FadeIn><p className={cx('eyebrow mb-4 flex items-center gap-3', align === 'center' && 'justify-center')}><span className="h-px w-8 bg-gold/60" />{eyebrow}</p></FadeIn>
        <RevealText text={title} className="font-display text-4xl font-medium leading-[1.02] text-ivory sm:text-5xl lg:text-6xl" />
        {sub && <FadeIn delay={0.15}><p className="mt-5 max-w-xl text-base leading-relaxed text-mist">{sub}</p></FadeIn>}
      </div>
      {action && <FadeIn delay={0.2}>{action}</FadeIn>}
    </div>
  );
}

export function Modal({ open, onClose, children, className, label }: { open: boolean; onClose: () => void; children: ReactNode; className?: string; label: string }) {
  useEffect(() => {
    if (!open) return;
    lockScroll();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => { unlockScroll(); window.removeEventListener('keydown', onKey); };
  }, [open, onClose]);
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label={label}>
          <motion.div className="absolute inset-0 bg-ink/80 backdrop-blur-md" onClick={onClose} />
          <motion.div
            className={cx('relative max-h-[92vh] w-full overflow-y-auto rounded-3xl border border-white/10 bg-night shadow-2xl', className)}
            initial={{ opacity: 0, y: 40, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 260, damping: 26 }}
            data-lenis-prevent
          >
            <button onClick={onClose} aria-label="Close" className="absolute right-4 top-4 z-10 grid h-10 w-10 place-items-center rounded-full bg-white/5 text-ivory transition hover:bg-white/15">
              <X size={18} />
            </button>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

export function Spinner({ className }: { className?: string }) {
  return <span className={cx('inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent', className)} />;
}

export function Empty({ icon, title, body, action }: { icon: ReactNode; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <motion.div animate={{ y: [0, -8, 0], rotate: [0, -3, 0] }} transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }} className="mb-6 grid h-20 w-20 place-items-center rounded-3xl border border-gold/20 bg-gold/5 text-gold">
        {icon}
      </motion.div>
      <h3 className="font-display text-3xl text-ivory">{title}</h3>
      {body && <p className="mt-2 max-w-sm text-sm text-mist">{body}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

/** Stars + score when a book has reviews; a quiet "No reviews yet" otherwise (never a fake 0★). */
export function Rating({ book, size = 13, compact = false, className }: { book: { rating: number; reviewCount: number }; size?: number; compact?: boolean; className?: string }) {
  if (!book.reviewCount) return <span className={cx('text-xs text-smoke', className)}>{compact ? 'New' : 'No reviews yet'}</span>;
  return (
    <span className={cx('inline-flex items-center gap-1.5 text-mist', className)}>
      <Stars value={book.rating} size={size} /> {book.rating.toFixed(1)}{!compact && ` · ${book.reviewCount} review${book.reviewCount === 1 ? '' : 's'}`}
    </span>
  );
}

/** "Under the guidance of …" for academy books, otherwise the author's name. */
export function Byline({ book, className }: { book: { author: string; guidance?: string }; className?: string }) {
  return book.guidance
    ? <span className={className}>Under the guidance of <span className="text-ivory/90">{book.guidance}</span></span>
    : <span className={className}>{book.author}</span>;
}
