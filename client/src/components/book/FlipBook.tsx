/**
 * Interactive page-turning reader. Leaves hinge on the spine; drag a page
 * corner (or use arrows / keyboard) to turn. The book opens from its cover and
 * closes again before the reader is dismissed.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, animate, motion, useMotionValue, useTransform, type MotionValue } from 'framer-motion';
import { ChevronLeft, ChevronRight, ShoppingBag, X } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import type { Book, SamplePage } from '../../lib/types';
import { api } from '../../lib/api';
import { CoverImage } from './CssBook';
import { useUi } from '../../store/ui';
import { useAddToCart } from './BookCard';
import { lockScroll, unlockScroll } from '../layout/smoothScroll';
import { money } from '../../lib/format';
import { Spinner } from '../ui/primitives';

function PageContent({ page, index, book }: { page: SamplePage | null; index: number; book: Book }) {
  if (!page) return <div className="h-full w-full" />;
  const num = <span className="absolute bottom-[4%] left-0 right-0 text-center font-display text-xs text-[#2c241a]/50">{index + 1}</span>;
  if (page.type === 'title') {
    return (
      <div className="page-prose flex h-full flex-col items-center justify-center px-[10%] text-center">
        <span className="mb-[8%] h-px w-12 bg-[#7a2335]/40" />
        <h2 className="font-serif text-[clamp(18px,3.4vmin,34px)] font-bold leading-tight">{page.heading}</h2>
        <p className="mt-[6%] font-display text-[clamp(14px,2.4vmin,22px)] italic">{page.text}</p>
        <span className="mt-[8%] h-px w-12 bg-[#7a2335]/40" />
        <p className="absolute bottom-[8%] text-[9px] font-semibold tracking-[0.4em] text-[#2c241a]/60">CSB IAS ACADEMY</p>
      </div>
    );
  }
  if (page.type === 'dedication' || page.type === 'end') {
    return (
      <div className="page-prose flex h-full flex-col items-center justify-center px-[14%] text-center">
        {page.heading && <h3 className="mb-4 font-serif text-[clamp(16px,2.8vmin,26px)] font-bold">{page.heading}</h3>}
        <p className="font-display text-[clamp(13px,2.2vmin,20px)] italic leading-relaxed">{page.text}</p>
        {page.type === 'end' && <p className="mt-6 text-[10px] font-semibold uppercase tracking-[0.3em] text-[#7a2335]">{money(book.discountPrice ?? book.price)}</p>}
        {num}
      </div>
    );
  }
  if (page.type === 'contents') {
    return (
      <div className="page-prose h-full px-[12%] pt-[14%]">
        <h3 className="mb-[10%] text-center text-[10px] font-semibold uppercase tracking-[0.4em]">{page.heading}</h3>
        {page.text.split('\n').map((l, i) => (
          <p key={i} className="flex items-baseline gap-2 py-[2.5%] font-display text-[clamp(12px,2.1vmin,19px)]">
            <span>{l}</span><span className="flex-1 border-b border-dotted border-[#2c241a]/30" /><span>{(i + 1) * 17}</span>
          </p>
        ))}
        {num}
      </div>
    );
  }
  return (
    <div className="page-prose h-full px-[11%] pt-[11%]">
      {page.heading && <h3 className="mb-[8%] text-center text-[10px] font-semibold uppercase tracking-[0.4em] text-[#7a2335]">{page.heading}</h3>}
      <p className={`text-justify font-display text-[clamp(12px,2.15vmin,19px)] leading-[1.55] ${page.type === 'chapter' ? 'first-letter:float-left first-letter:mr-2 first-letter:font-serif first-letter:text-[3.2em] first-letter:leading-[0.8] first-letter:text-[#7a2335]' : 'indent-6'}`}>
        {page.text}
      </p>
      {num}
    </div>
  );
}

function Paper({ children, side }: { children: React.ReactNode; side: 'left' | 'right' }) {
  return (
    <div className="paper relative h-full w-full overflow-hidden">
      {children}
      <div className={`pointer-events-none absolute inset-y-0 w-[14%] ${side === 'right' ? 'left-0 bg-gradient-to-r from-[#6b4a1e]/25' : 'right-0 bg-gradient-to-l from-[#6b4a1e]/25'} to-transparent`} />
    </div>
  );
}

interface LeafDef { front: React.ReactNode; back: React.ReactNode }

function Leaf({ def, index, count, target, drag, pageW, pageH }: {
  def: LeafDef; index: number; count: number; target: number; drag: { leaf: number; angle: number } | null; pageW: number; pageH: number;
}) {
  const rot = useMotionValue(0);
  const dragging = drag?.leaf === index;
  useEffect(() => {
    if (dragging) { rot.set(drag!.angle); return; }
    const c = animate(rot, target, { type: 'spring', stiffness: 70, damping: 15, mass: 0.9, delay: 0 });
    return () => c.stop();
  }, [target, dragging, drag?.angle, rot, drag]);

  const zIndex = useTransform(rot, (r) => (r < -90 ? 10 + index : 10 + count - index));
  const shade = useTransform(rot, (r) => Math.sin((-r * Math.PI) / 180) * 0.45);
  const skew = useTransform(rot, (r) => Math.sin((-r * Math.PI) / 180) * -2.5);

  return (
    <motion.div
      className="absolute top-0 preserve-3d"
      style={{ left: pageW, width: pageW, height: pageH, rotateY: rot, skewY: skew, zIndex, transformOrigin: '0% 50%' }}
    >
      <div className="backface-hidden absolute inset-0 overflow-hidden rounded-r-md shadow-[0_10px_30px_rgba(0,0,0,.35)]">
        {def.front}
        <Shade value={shade} dir="right" />
      </div>
      <div className="backface-hidden absolute inset-0 overflow-hidden rounded-l-md" style={{ transform: 'rotateY(180deg)' }}>
        {def.back}
        <Shade value={shade} dir="left" />
      </div>
    </motion.div>
  );
}

function Shade({ value, dir }: { value: MotionValue<number>; dir: 'left' | 'right' }) {
  return (
    <motion.div
      className="pointer-events-none absolute inset-0"
      style={{ opacity: value, background: dir === 'right' ? 'linear-gradient(90deg, rgba(0,0,0,.5), rgba(0,0,0,.05) 40%, rgba(255,255,255,.15) 85%, rgba(0,0,0,.2))' : 'linear-gradient(270deg, rgba(0,0,0,.5), rgba(0,0,0,.05) 40%, rgba(255,255,255,.15) 85%, rgba(0,0,0,.2))' }}
    />
  );
}

function useBookSize(single: boolean) {
  const calc = () => {
    const vw = window.innerWidth, vh = window.innerHeight;
    const maxH = vh - (vw < 640 ? 200 : 220);
    let pageW = single ? Math.min(vw - 40, 420) : Math.min((vw - 80) / 2, 460);
    let pageH = pageW * 1.42;
    if (pageH > maxH) { pageH = maxH; pageW = pageH / 1.42; }
    return { pageW: Math.round(pageW), pageH: Math.round(pageH) };
  };
  const [s, set] = useState(calc);
  useEffect(() => { const on = () => set(calc()); window.addEventListener('resize', on); return () => window.removeEventListener('resize', on); }, [single]); // eslint-disable-line
  return s;
}

function Reader({ book, onClose }: { book: Book; onClose: () => void }) {
  const single = typeof window !== 'undefined' && window.innerWidth < 720;
  const { pageW, pageH } = useBookSize(single);
  const pages = book.sample ?? [];
  const addToCart = useAddToCart();

  const leaves: LeafDef[] = useMemo(() => {
    const list: LeafDef[] = [{
      front: <div className="relative h-full w-full"><CoverImage book={book} /><div className="absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-black/50 to-transparent" /></div>,
      back: <div className="h-full w-full" style={{ background: `radial-gradient(circle at 30% 20%, ${book.cover.palette[1]}, ${book.cover.palette[0]})` }}><div className="flex h-full items-center justify-center"><p className="font-display text-sm italic tracking-wide" style={{ color: book.cover.palette[2] }}>CSB IAS Academy</p></div></div>,
    }];
    for (let i = 0; i < pages.length; i += 2) {
      list.push({
        front: <Paper side="right"><PageContent page={pages[i]} index={i} book={book} /></Paper>,
        back: <Paper side="left"><PageContent page={pages[i + 1] ?? null} index={i + 1} book={book} /></Paper>,
      });
    }
    return list;
  }, [book, pages]);

  const [flipped, setFlipped] = useState(0);
  const [closing, setClosing] = useState(false);
  const [drag, setDrag] = useState<{ leaf: number; angle: number; startX: number; dir: 1 | -1 } | null>(null);
  const count = leaves.length;

  useEffect(() => { const t = setTimeout(() => setFlipped(1), 450); return () => clearTimeout(t); }, []);

  const next = useCallback(() => setFlipped((f) => Math.min(count, f + 1)), [count]);
  const prev = useCallback(() => setFlipped((f) => Math.max(0, f - 1)), []);
  const close = useCallback(() => {
    if (closing) return;
    setClosing(true);
    setFlipped(0);
    setTimeout(onClose, flipped > 0 ? 900 : 200);
  }, [closing, flipped, onClose]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') next();
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev, close]);

  const stage = useRef<HTMLDivElement>(null);
  const onDown = (e: React.PointerEvent) => {
    if (!stage.current) return;
    const r = stage.current.getBoundingClientRect();
    const spineX = r.left + pageW;
    const forward = single ? e.clientX > spineX + pageW * 0.35 : e.clientX > spineX;
    if (forward && flipped >= count) return;
    if (!forward && flipped <= 0) return;
    (e.target as Element).setPointerCapture?.(e.pointerId);
    const leaf = forward ? flipped : flipped - 1;
    setDrag({ leaf, angle: forward ? 0 : -180, startX: e.clientX, dir: forward ? 1 : -1 });
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    const p = Math.max(0, Math.min(1, (drag.dir === 1 ? -dx : dx) / (pageW * 1.3)));
    setDrag({ ...drag, angle: drag.dir === 1 ? -180 * p : -180 + 180 * p });
  };
  const onUp = () => {
    if (!drag) return;
    const moved = drag.dir === 1 ? drag.angle < -50 : drag.angle > -130;
    const tap = drag.dir === 1 ? drag.angle > -3 : drag.angle < -177;
    if (moved || tap) drag.dir === 1 ? next() : prev();
    setDrag(null);
  };

  const isOpen = flipped > 0;
  const offset = single ? -pageW : flipped === 0 ? -pageW / 2 : 0;
  const progress = Math.round((Math.max(0, flipped - 1) / Math.max(1, count - 1)) * 100);

  return (
    <motion.div className="fixed inset-0 z-[90] flex flex-col items-center justify-center overflow-hidden" initial={{ opacity: 0 }} animate={{ opacity: closing ? 0 : 1 }} transition={{ duration: closing ? 0.5 : 0.4, delay: closing ? 0.5 : 0 }} role="dialog" aria-modal="true" aria-label={`Preview of ${book.title}`}>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#1c2550_0%,#080b16_70%)]" onClick={close} />
      <div className="pointer-events-none absolute inset-0 opacity-40" style={{ background: 'radial-gradient(600px 300px at 50% 15%, rgba(212,175,55,.25), transparent 70%)' }} />

      <div className="relative z-10 mb-5 flex w-full max-w-5xl items-center justify-between gap-4 px-5">
        <div className="min-w-0">
          <p className="eyebrow">Reading preview</p>
          <h2 className="truncate font-display text-2xl text-ivory sm:text-3xl">{book.title}</h2>
          <p className="text-sm text-mist">{book.author}</p>
        </div>
        <button onClick={close} className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/10 bg-white/5 text-ivory transition hover:border-gold/50" aria-label="Close preview"><X size={18} /></button>
      </div>

      <motion.div
        initial={{ y: 60, rotateX: 25, scale: 0.85, opacity: 0 }}
        animate={{ y: 0, rotateX: closing ? 18 : 8, scale: closing ? 0.9 : 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 90, damping: 18 }}
        className={`relative z-10 ${single ? 'overflow-hidden rounded-md' : ''}`}
        style={{ perspective: 2400, width: single ? pageW : pageW * 2, height: pageH }}
      >
        <motion.div
          ref={stage}
          className="absolute top-0 touch-none select-none"
          style={{ width: pageW * 2, height: pageH, perspective: 2200, left: 0 }}
          animate={{ x: offset }}
          transition={{ type: 'spring', stiffness: 80, damping: 18 }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          {/* shadow under the open book */}
          <div className="absolute -bottom-8 left-[5%] right-[5%] h-10 rounded-[50%] bg-black/70 blur-2xl" />
          {/* back cover base (right) and inside cover (left) */}
          <div className="absolute top-0 overflow-hidden rounded-r-md" style={{ left: pageW, width: pageW, height: pageH, background: book.cover.palette[0], zIndex: 1, boxShadow: '0 30px 60px -20px rgba(0,0,0,.7)' }}>
            <div className="paper absolute inset-[6px] left-0 flex items-center justify-center rounded-r-sm">
              <div className="px-10 text-center">
                <p className="font-display text-xl italic text-[#2c241a]/70">Continue your preparation…</p>
                <button onClick={(e) => { e.stopPropagation(); addToCart(book); }} onPointerDown={(e) => e.stopPropagation()} className="btn btn-burgundy mt-5 text-xs"><ShoppingBag size={14} /> Add to cart · {money(book.discountPrice ?? book.price)}</button>
              </div>
            </div>
          </div>
          {isOpen && <div className="absolute top-0 rounded-l-md" style={{ left: 0, width: pageW, height: pageH, background: book.cover.palette[0], zIndex: 1, boxShadow: '0 30px 60px -20px rgba(0,0,0,.7)' }} />}
          {/* spine shadow */}
          {isOpen && <div className="pointer-events-none absolute top-0 z-[200] h-full w-10 -translate-x-1/2 bg-gradient-to-r from-transparent via-black/25 to-transparent" style={{ left: pageW }} />}
          {leaves.map((def, i) => (
            <Leaf key={i} def={def} index={i} count={count} target={i < flipped ? -180 : 0} drag={drag && drag.leaf === i ? drag : null} pageW={pageW} pageH={pageH} />
          ))}
        </motion.div>
      </motion.div>

      <div className="relative z-10 mt-8 flex items-center gap-4">
        <button onClick={prev} disabled={flipped <= 0} className="btn btn-ghost h-12 w-12 p-0" aria-label="Previous page"><ChevronLeft size={18} /></button>
        <div className="w-40 text-center">
          <div className="h-1 overflow-hidden rounded-full bg-white/10"><motion.div className="h-full bg-gold" animate={{ width: `${progress}%` }} /></div>
          <p className="mt-2 text-[11px] uppercase tracking-[0.2em] text-mist">{flipped === 0 ? 'Cover' : flipped >= count ? 'The end' : `Spread ${flipped} of ${count - 1}`}</p>
        </div>
        <button onClick={next} disabled={flipped >= count} className="btn btn-ghost h-12 w-12 p-0" aria-label="Next page"><ChevronRight size={18} /></button>
      </div>
      <p className="relative z-10 mt-3 hidden text-xs text-smoke sm:block">Drag a page, click the arrows, or use ← → keys</p>
    </motion.div>
  );
}

/** Global reader mounted once in the app shell; open it with useUi().openReader(book). */
export function FlipBookHost() {
  const book = useUi((s) => s.reader);
  const openReader = useUi((s) => s.openReader);
  const needsFetch = !!book && !book.sample;
  const { data, isLoading } = useQuery({ queryKey: ['book', book?.slug], queryFn: () => api.book(book!.slug), enabled: needsFetch });
  const full = book?.sample ? book : data;
  useEffect(() => {
    if (!book) return;
    lockScroll();
    return () => unlockScroll();
  }, [book]);
  return (
    <AnimatePresence>
      {book && (isLoading || !full) && (
        <motion.div key="loading" className="fixed inset-0 z-[90] grid place-items-center bg-ink/80 backdrop-blur" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <Spinner className="h-8 w-8 text-gold" />
        </motion.div>
      )}
      {book && full && <Reader key={full.id} book={full} onClose={() => openReader(null)} />}
    </AnimatePresence>
  );
}
