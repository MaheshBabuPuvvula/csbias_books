import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useMotionValue, useSpring } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, CheckCircle2, Info, Search, X, XCircle } from 'lucide-react';
import { useUi } from '../../store/ui';
import { api } from '../../lib/api';
import { CoverImage } from '../book/CssBook';
import { money } from '../../lib/format';
import { lockScroll, unlockScroll } from './smoothScroll';
import { useFinePointer } from '../../hooks/media';

export function SearchOverlay() {
  const open = useUi((s) => s.searchOpen);
  const setOpen = useUi((s) => s.setSearch);
  const [q, setQ] = useState('');
  const [debounced, setDebounced] = useState('');
  const navigate = useNavigate();
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => { const t = setTimeout(() => setDebounced(q.trim()), 200); return () => clearTimeout(t); }, [q]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen(true); }
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setOpen]);
  useEffect(() => {
    if (!open) return;
    lockScroll();
    setTimeout(() => input.current?.focus(), 100);
    return () => unlockScroll();
  }, [open]);

  const { data, isFetching } = useQuery({ queryKey: ['search', debounced], queryFn: () => api.books({ q: debounced, limit: 6 }), enabled: debounced.length > 1 });

  const submit = (e: React.FormEvent) => { e.preventDefault(); setOpen(false); navigate(`/shop?q=${encodeURIComponent(q)}`); };

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[85] flex justify-center bg-ink/85 px-4 pt-[12vh] backdrop-blur-xl" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} data-lenis-prevent>
          <motion.div className="w-full max-w-2xl" initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -20, opacity: 0 }} onClick={(e) => e.stopPropagation()}>
            <form onSubmit={submit} className="glass flex items-center gap-3 rounded-full px-6 py-4">
              <Search size={20} className="text-gold" />
              <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search titles, authors, ISBN…" className="flex-1 bg-transparent font-display text-2xl text-ivory outline-none placeholder:text-smoke" aria-label="Search books" />
              <button type="button" onClick={() => setOpen(false)} aria-label="Close search" className="text-mist hover:text-ivory"><X size={20} /></button>
            </form>
            <div className="mt-4 space-y-2">
              {isFetching && <p className="px-6 text-sm text-mist">Searching the shelves…</p>}
              {data?.items.map((b, i) => (
                <motion.div key={b.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                  <Link to={`/book/${b.slug}`} onClick={() => setOpen(false)} className="flex items-center gap-4 rounded-2xl px-4 py-3 transition hover:bg-white/5">
                    <span className="h-14 w-10 shrink-0 overflow-hidden rounded-[2px]"><CoverImage book={b} /></span>
                    <span className="min-w-0 flex-1"><span className="block truncate font-display text-xl text-ivory">{b.title}</span><span className="text-xs text-mist">{b.author}</span></span>
                    <span className="text-sm text-gold-soft">{money(b.discountPrice ?? b.price)}</span>
                  </Link>
                </motion.div>
              ))}
              {debounced.length > 1 && data && data.items.length === 0 && <p className="px-6 text-sm text-mist">No books match “{debounced}”. Try another title or author.</p>}
              {data && data.total > 6 && (
                <button onClick={submit} className="flex items-center gap-2 px-6 py-2 text-sm text-gold hover:underline">See all {data.total} results <ArrowRight size={14} /></button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Toasts() {
  const toasts = useUi((s) => s.toasts);
  const dismiss = useUi((s) => s.dismiss);
  return (
    <div className="pointer-events-none fixed bottom-5 left-1/2 z-[100] flex w-[min(92vw,380px)] -translate-x-1/2 flex-col gap-2 sm:left-auto sm:right-5 sm:translate-x-0" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div key={t.id} layout initial={{ opacity: 0, y: 30, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, x: 60 }}
            className="glass pointer-events-auto flex items-start gap-3 rounded-2xl px-4 py-3 shadow-2xl" onClick={() => dismiss(t.id)}>
            {t.tone === 'error' ? <XCircle size={18} className="mt-0.5 text-red-400" /> : t.tone === 'info' ? <Info size={18} className="mt-0.5 text-gold" /> : <CheckCircle2 size={18} className="mt-0.5 text-emerald-400" />}
            <div className="min-w-0"><p className="text-sm font-semibold text-ivory">{t.title}</p>{t.body && <p className="truncate text-xs text-mist">{t.body}</p>}</div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/** First-load animation: a little book whose pages riffle open. */
export function Preloader({ done }: { done: boolean }) {
  return (
    <AnimatePresence>
      {!done && (
        <motion.div className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-ink" exit={{ clipPath: 'inset(0 0 100% 0)' }} transition={{ duration: 0.9, ease: [0.76, 0, 0.24, 1] }}>
          <div className="relative h-24 w-36 [perspective:600px]">
            <div className="absolute left-0 top-0 h-24 w-[72px] rounded-l-md bg-gradient-to-br from-gold-soft to-gold-deep" />
            <div className="absolute right-0 top-0 h-24 w-[72px] rounded-r-md bg-gradient-to-bl from-gold-soft to-gold-deep" />
            {[0, 1, 2, 3, 4].map((i) => (
              <motion.div key={i} className="paper absolute left-[72px] top-1 h-[88px] w-[66px] origin-left rounded-r-sm"
                animate={{ rotateY: [0, -180, -180, 0] }} transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.15, ease: 'easeInOut', times: [0, 0.4, 0.6, 1] }} />
            ))}
          </div>
          <motion.p className="mt-8 font-display text-2xl tracking-[0.3em] text-ivory" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>CSB IAS ACADEMY</motion.p>
          <p className="mt-1 text-[10px] uppercase tracking-[0.5em] text-gold">Opening the bookstore</p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Soft golden cursor ring that grows over interactive elements (mouse only). */
export function Cursor() {
  const fine = useFinePointer();
  const x = useMotionValue(-100), y = useMotionValue(-100);
  const sx = useSpring(x, { stiffness: 500, damping: 40, mass: 0.3 });
  const sy = useSpring(y, { stiffness: 500, damping: 40, mass: 0.3 });
  const [hover, setHover] = useState(false);
  const [down, setDown] = useState(false);
  useEffect(() => {
    if (!fine) return;
    const move = (e: PointerEvent) => {
      x.set(e.clientX); y.set(e.clientY);
      const t = e.target as HTMLElement;
      setHover(!!t.closest?.('a,button,[role=button],input,select,textarea,label,canvas'));
    };
    const d = () => setDown(true), u = () => setDown(false);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerdown', d);
    window.addEventListener('pointerup', u);
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerdown', d); window.removeEventListener('pointerup', u); };
  }, [fine, x, y]);
  if (!fine) return null;
  return (
    <motion.div aria-hidden className="pointer-events-none fixed left-0 top-0 z-[150] rounded-full border border-gold/70 mix-blend-difference"
      style={{ x: sx, y: sy, translateX: '-50%', translateY: '-50%' }}
      animate={{ width: hover ? 46 : 18, height: hover ? 46 : 18, backgroundColor: hover ? 'rgba(212,175,55,0.12)' : 'rgba(212,175,55,0)', scale: down ? 0.8 : 1 }}
      transition={{ type: 'spring', stiffness: 400, damping: 28 }}
    />
  );
}
