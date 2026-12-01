import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, ShoppingBag, Sparkles, Send, Check, Mail } from 'lucide-react';
import type { Book } from '../../lib/types';
import { CssBook } from '../book/CssBook';
import { useAddToCart } from '../book/BookCard';
import { Byline, FadeIn, Price, Rating, RevealText, SectionHeading, Spinner } from '../ui/primitives';
import { useUi, toast } from '../../store/ui';
import { categoryName, cx } from '../../lib/format';
import { api } from '../../lib/api';
import { useNavigate } from 'react-router-dom';

const ShowcaseScene = lazy(() => import('../three/ShowcaseScene'));

/* ------------------------------------------------------------------ */
/* Book of the Day — WebGL spotlight                                   */
/* ------------------------------------------------------------------ */

export function BookOfTheDay({ book }: { book: Book }) {
  const [open, setOpen] = useState(false);
  const [spread, setSpread] = useState(0);
  const [leaves, setLeaves] = useState(0);
  const openReader = useUi((s) => s.openReader);
  const addToCart = useAddToCart();
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) { setSpread(0); return; }
    const id = setInterval(() => setSpread((s) => (s >= leaves ? 0 : s + 1)), 2200);
    return () => clearInterval(id);
  }, [open, leaves]);

  return (
    <section className="relative overflow-hidden py-24 lg:py-32" aria-label="Book of the day">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_30%_50%,rgba(212,175,55,.12),transparent_70%)]" />
      <div className="section relative grid items-center gap-10 lg:grid-cols-[1.15fr_1fr]">
        <div className="relative order-2 h-[440px] sm:h-[560px] lg:order-1 lg:h-[640px]">
          <div className="absolute inset-x-[10%] bottom-[8%] top-[4%] rounded-full bg-gold/[0.06] blur-3xl" />
          <Suspense fallback={<div className="grid h-full place-items-center"><Spinner className="h-8 w-8 text-gold" /></div>}>
            <ShowcaseScene book={book} controls={{ open, spread, face: 'front', autoRotate: true }} onLeafCount={setLeaves} />
          </Suspense>
          <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-2">
            <button onClick={() => setOpen((o) => !o)} className="btn btn-ghost text-xs backdrop-blur">{open ? 'Close the book' : 'Open the book'}</button>
          </div>
        </div>
        <div className="order-1 lg:order-2">
          <FadeIn><p className="eyebrow mb-5 flex items-center gap-2"><Sparkles size={14} /> Book of the week</p></FadeIn>
          <RevealText text={book.title} as="h2" className="font-display text-5xl leading-[0.98] text-ivory sm:text-6xl lg:text-7xl" />
          <FadeIn delay={0.1}>
            <p className="mt-4 text-lg text-mist"><Byline book={book} /></p>
            <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-mist">
              <Rating book={book} />
              <span className="h-1 w-1 rounded-full bg-mist/40" /> {categoryName(book.categoryId)}
              <span className="h-1 w-1 rounded-full bg-mist/40" /> {book.pages} pages
            </div>
          </FadeIn>
          <FadeIn delay={0.2}>
            <p className="mt-6 max-w-lg text-base leading-relaxed text-mist">{book.description}</p>
            <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-gold">Prepared by</p>
              <p className="mt-2 text-sm leading-relaxed text-mist">{book.author}, CSB IAS Academy — drawing on more than 20 years of guiding UPSC aspirants in Hyderabad and Vijayawada.</p>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Price book={book} large />
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <button className="btn btn-gold px-7 py-4" onClick={() => { addToCart(book); navigate('/checkout'); }}><ShoppingBag size={16} /> Buy now</button>
              <button className="btn btn-ghost px-7 py-4" onClick={() => openReader(book)}><BookOpen size={16} /> Read preview</button>
            </div>
          </FadeIn>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Interactive virtual bookshelf                                       */
/* ------------------------------------------------------------------ */

function ShelfBook({ book, onPick, picked, dimmed, seed }: { book: Book; onPick: (b: Book) => void; picked: boolean; dimmed: boolean; seed: number }) {
  const w = 132 + (seed % 5) * 14;                       // cover width = depth into the shelf
  const d = Math.max(28, Math.min(58, 22 + (book.dimensions?.thickness ?? 0.25) * 90)); // visible spine width
  const h = w * 1.5;
  const tilt = seed % 9 === 0 ? -6 : 0;
  return (
    <motion.button
      type="button"
      onClick={() => onPick(book)}
      aria-label={`Pull ${book.title} from the shelf`}
      className="group relative shrink-0 [perspective:900px] focus-visible:outline-none"
      style={{ width: d, height: h, zIndex: picked ? 40 : 1 }}
      animate={{ opacity: dimmed ? 0.35 : 1, rotateZ: picked ? 0 : tilt }}
      whileHover={picked ? undefined : { y: -16 }}
      transition={{ type: 'spring', stiffness: 220, damping: 20 }}
    >
      <motion.div
        className="absolute bottom-0 preserve-3d"
        style={{ left: (d - w) / 2 }}
        animate={picked ? { rotateY: 18, z: 260, y: -60, x: 0, scale: 1.15 } : { rotateY: 90, z: 0, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 70, damping: 15 }}
      >
        <CssBook book={book} width={w} depth={d} rotateY={0} shine={false} />
      </motion.div>
      <span className="pointer-events-none absolute -bottom-1 left-1/2 h-2 w-[140%] -translate-x-1/2 rounded-full bg-gold/0 blur-md transition group-hover:bg-gold/50 group-focus-visible:bg-gold/60" />
    </motion.button>
  );
}

export function VirtualShelf({ books }: { books: Book[] }) {
  const [picked, setPicked] = useState<Book | null>(null);
  const reader = useUi((s) => s.reader);
  const openReader = useUi((s) => s.openReader);
  const rows = useMemo(() => [books.slice(0, 15), books.slice(15, 30)].filter((r) => r.length), [books]);

  useEffect(() => { if (!reader && picked) { const t = setTimeout(() => setPicked(null), 300); return () => clearTimeout(t); } }, [reader]); // eslint-disable-line

  const pick = (b: Book) => {
    if (picked?.id === b.id) return openReader(b);
    setPicked(b);
    setTimeout(() => openReader(b), 1100);
  };

  return (
    <section className="relative overflow-hidden py-24 lg:py-32" id="library">
      <div className="section">
        <SectionHeading eyebrow="The academy library" title="Browse the shelves" sub="Hover a spine to find it, then click to pull it from the shelf and read its opening pages." />
      </div>
      <div className="section">
        <div className="relative overflow-hidden rounded-[36px] border border-white/[0.06] bg-[linear-gradient(180deg,#191109_0%,#0f0a06_100%)] px-4 pb-10 pt-12 shadow-[inset_0_40px_120px_rgba(0,0,0,.6)] sm:px-10">
          {/* warm lamp glow */}
          <div className="pointer-events-none absolute left-1/2 top-[-120px] h-[340px] w-[620px] -translate-x-1/2 rounded-full bg-[#ffb85c]/20 blur-3xl" />
          <div className="pointer-events-none absolute inset-0 opacity-[0.12]" style={{ backgroundImage: 'repeating-linear-gradient(90deg, rgba(255,255,255,.05) 0 2px, transparent 2px 120px)' }} />
          {rows.map((row, r) => (
            <div key={r} className="relative mb-12 last:mb-0">
              <div className="no-scrollbar flex items-end gap-[3px] overflow-x-auto px-2 pt-24 sm:justify-center sm:overflow-visible" data-lenis-prevent-wheel>
                {row.map((b, i) => (
                  <ShelfBook key={b.id} book={b} seed={i * 7 + r * 3 + 1} onPick={pick} picked={picked?.id === b.id} dimmed={!!picked && picked.id !== b.id} />
                ))}
                <div className="ml-3 h-40 w-10 shrink-0 rounded-sm bg-gradient-to-b from-[#3b2a1a] to-[#22170d] shadow-lg" aria-hidden />
              </div>
              {/* plank */}
              <div className="relative h-5 rounded-sm bg-gradient-to-b from-[#7a5634] via-[#5a3c22] to-[#3a2614] shadow-[0_20px_30px_-8px_rgba(0,0,0,.8)]">
                <div className="absolute inset-x-0 top-0 h-px bg-[#c59a66]/50" />
              </div>
              <div className="mx-3 h-3 bg-gradient-to-b from-black/60 to-transparent" />
            </div>
          ))}
          <AnimatePresence>
            {picked && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="pointer-events-none absolute inset-x-0 bottom-4 text-center">
                <p className="font-display text-2xl text-ivory">{picked.title}</p>
                <p className="text-xs text-mist">Opening preview…</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Newsletter                                                          */
/* ------------------------------------------------------------------ */

export function Newsletter() {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'loading' | 'done'>('idle');
  const [error, setError] = useState('');
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return setError('Please enter a valid email address.');
    setState('loading');
    try {
      const r = await api.subscribe(email);
      setState('done');
      toast(r.already ? 'You are already subscribed' : 'Welcome to the club!', 'Check your inbox for a little something.');
    } catch (err) { setState('idle'); setError((err as Error).message); }
  };
  return (
    <section className="section py-24">
      <div className="relative overflow-hidden rounded-[40px] border border-gold/20 bg-gradient-to-br from-burgundy/50 via-navy to-night px-6 py-16 sm:px-12 lg:px-20 lg:py-24">
        <div className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full bg-gold/20 blur-3xl" />
        {/* floating envelopes / letters */}
        {[0, 1, 2, 3, 4].map((i) => (
          <motion.div key={i} aria-hidden className="pointer-events-none absolute hidden text-gold/20 md:block"
            style={{ right: `${6 + i * 9}%`, top: `${15 + (i % 3) * 25}%` }}
            animate={{ y: [0, -18, 0], rotate: [i * 6 - 10, i * 6, i * 6 - 10] }} transition={{ duration: 5 + i, repeat: Infinity, ease: 'easeInOut' }}>
            <Mail size={28 + i * 8} strokeWidth={1} />
          </motion.div>
        ))}
        <div className="relative max-w-2xl">
          <p className="eyebrow mb-5">Latest announcements</p>
          <RevealText text="Stay connected with every UPSC update." className="font-display text-4xl leading-[1.02] text-ivory sm:text-6xl" />
          <p className="mt-5 max-w-lg text-mist">New book releases, monthly magazine alerts, test-series schedules and course announcements from CSB IAS Academy — straight to your inbox.</p>
          <form onSubmit={submit} className="mt-8 flex max-w-lg flex-col gap-3 sm:flex-row" noValidate>
            <label htmlFor="nl-email" className="sr-only">Email address</label>
            <input id="nl-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="input h-14 flex-1 rounded-full px-6" disabled={state === 'done'} />
            <motion.button whileTap={{ scale: 0.96 }} className={cx('btn h-14 px-8', state === 'done' ? 'btn-ghost' : 'btn-gold')} disabled={state !== 'idle'}>
              <AnimatePresence mode="wait" initial={false}>
                {state === 'done' ? <motion.span key="d" initial={{ scale: 0 }} animate={{ scale: 1 }} className="flex items-center gap-2"><Check size={16} /> Subscribed</motion.span>
                  : state === 'loading' ? <motion.span key="l"><Spinner /></motion.span>
                  : <motion.span key="i" className="flex items-center gap-2">Subscribe <Send size={15} /></motion.span>}
              </AnimatePresence>
            </motion.button>
          </form>
          {error && <p className="mt-3 text-sm text-red-300" role="alert">{error}</p>}
          <p className="mt-4 text-xs text-smoke">By subscribing you agree to our <Link to="/privacy" className="underline">privacy policy</Link>. Unsubscribe anytime.</p>
        </div>
      </div>
    </section>
  );
}
