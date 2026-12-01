import { lazy, Suspense, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, ChevronLeft, ChevronRight, Minus, Plus, RotateCcw, ShieldCheck, ShoppingBag, Truck, Undo2, BadgeCheck, Star } from 'lucide-react';
import { api } from '../lib/api';
import { useBook } from '../hooks/queries';
import { useAddToCart, WishButton, BookCard } from '../components/book/BookCard';
import { Byline, Empty, FadeIn, Price, Rating, SectionHeading, Spinner, Stars } from '../components/ui/primitives';
import { useUi, toast } from '../store/ui';
import { useAuth } from '../store/auth';
import { categoryName, cx, date } from '../lib/format';
import { useCover } from '../hooks/useCover';

const ShowcaseScene = lazy(() => import('../components/three/ShowcaseScene'));

export default function BookDetail() {
  const { slug } = useParams();
  const { data: book, isLoading, error } = useBook(slug);
  const { data: related } = useQuery({ queryKey: ['related', slug], queryFn: () => api.related(slug!), enabled: !!slug });
  const [qty, setQty] = useState(1);
  const [face, setFace] = useState<'front' | 'back' | 'spine'>('front');
  const [open, setOpen] = useState(false);
  const [spread, setSpread] = useState(0);
  const [leaves, setLeaves] = useState(0);
  const [tab, setTab] = useState<'description' | 'details' | 'reviews'>('description');
  const addToCart = useAddToCart();
  const openReader = useUi((s) => s.openReader);
  const navigate = useNavigate();
  const coverUrl = useCover(book);

  if (isLoading) return <div className="grid min-h-screen place-items-center"><Spinner className="h-8 w-8 text-gold" /></div>;
  if (error || !book) return <div className="section pt-40"><Empty icon={<BookOpen size={32} />} title="Book not found" body="It may have been moved to another shelf." action={<Link to="/shop" className="btn btn-gold">Browse the shop</Link>} /></div>;

  const toggleOpen = () => { setOpen((o) => !o); setSpread(0); setFace('front'); };

  return (
    <div className="pt-24">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[900px] opacity-40" style={{ background: `radial-gradient(ellipse 60% 50% at 30% 40%, ${book.cover.palette[1]}, transparent 70%)` }} />
      <div className="section relative">
        <nav className="mb-6 flex items-center gap-2 text-xs text-mist" aria-label="Breadcrumb">
          <Link to="/" className="hover:text-ivory">Home</Link><span>/</span>
          <Link to="/shop" className="hover:text-ivory">Shop</Link><span>/</span>
          <Link to={`/shop?category=${book.categoryId}`} className="hover:text-ivory">{categoryName(book.categoryId)}</Link><span>/</span>
          <span className="truncate text-ivory">{book.title}</span>
        </nav>

        <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
          {/* 3D stage */}
          <div className="lg:sticky lg:top-24 lg:self-start">
            <div className="relative h-[460px] overflow-hidden rounded-[36px] border border-white/[0.07] bg-gradient-to-b from-white/[0.04] to-transparent sm:h-[580px]">
              <Suspense fallback={<div className="grid h-full place-items-center">{coverUrl && <img src={coverUrl} alt="" className="h-[60%] rounded shadow-2xl" />}</div>}>
                <ShowcaseScene book={book} controls={{ open, spread, face }} onLeafCount={setLeaves} spotlight={false} />
              </Suspense>
              <p className="pointer-events-none absolute left-1/2 top-5 -translate-x-1/2 text-[10px] uppercase tracking-[0.3em] text-smoke">Drag to rotate</p>
              <div className="absolute inset-x-0 bottom-4 flex flex-wrap items-center justify-center gap-2 px-4">
                {!open && (['front', 'spine', 'back'] as const).map((f) => (
                  <button key={f} onClick={() => setFace(f)} className={cx('rounded-full px-4 py-2 text-xs font-semibold capitalize backdrop-blur transition', face === f ? 'bg-gold text-ink' : 'bg-ink/50 text-mist hover:text-ivory')}>{f}</button>
                ))}
                {open && (
                  <>
                    <button onClick={() => setSpread((s) => Math.max(0, s - 1))} disabled={spread === 0} className="grid h-9 w-9 place-items-center rounded-full bg-ink/60 text-ivory backdrop-blur disabled:opacity-40" aria-label="Previous page"><ChevronLeft size={16} /></button>
                    <span className="px-2 text-xs text-mist">Page {spread * 2 + 1}–{spread * 2 + 2}</span>
                    <button onClick={() => setSpread((s) => Math.min(leaves, s + 1))} disabled={spread >= leaves} className="grid h-9 w-9 place-items-center rounded-full bg-ink/60 text-ivory backdrop-blur disabled:opacity-40" aria-label="Next page"><ChevronRight size={16} /></button>
                  </>
                )}
                <button onClick={toggleOpen} className="flex items-center gap-2 rounded-full bg-ivory px-4 py-2 text-xs font-semibold text-ink">{open ? <><RotateCcw size={13} /> Close book</> : <><BookOpen size={13} /> Open book</>}</button>
              </div>
            </div>
          </div>

          {/* Details */}
          <div>
            <FadeIn>
              <div className="flex flex-wrap gap-2">
                <Link to={`/shop?category=${book.categoryId}`} className="eyebrow rounded-full border border-gold/30 px-3 py-1.5">{categoryName(book.categoryId)}</Link>
                {book.isBestseller && <span className="rounded-full bg-gold px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-ink">Bestseller</span>}
                {book.isNew && <span className="rounded-full bg-ivory px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-ink">New</span>}
              </div>
              <h1 className="mt-5 font-display text-5xl leading-[0.98] text-ivory sm:text-6xl">{book.title}</h1>
              {book.subtitle && <p className="mt-3 text-sm font-semibold uppercase tracking-[0.14em] text-gold-soft">{book.subtitle}</p>}
              <p className="mt-2 text-lg text-mist"><Byline book={book} /> · <Link to={`/shop?author=${book.authorId}`} className="text-gold-soft hover:underline">{book.author}</Link></p>
              <button onClick={() => setTab('reviews')} className="mt-4 text-sm hover:text-ivory"><Rating book={book} /></button>
            </FadeIn>

            <FadeIn delay={0.1} className="mt-8 rounded-3xl border border-white/[0.08] bg-white/[0.03] p-6">
              <Price book={book} large />
              <p className="mt-1 text-xs text-smoke">Inclusive of all taxes</p>
              <p className={cx('mt-3 flex items-center gap-2 text-sm', book.stock > 10 ? 'text-emerald-400' : book.stock > 0 ? 'text-amber-400' : 'text-red-400')}>
                <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-current" /></span>
                {book.stock > 10 ? 'In stock — ships within 24 hours' : book.stock > 0 ? `Hurry, only ${book.stock} left` : 'Currently out of stock'}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <div className="flex items-center rounded-full border border-white/10 bg-white/5" aria-label="Quantity">
                  <button className="grid h-12 w-12 place-items-center" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity"><Minus size={15} /></button>
                  <motion.span key={qty} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="w-8 text-center font-semibold">{qty}</motion.span>
                  <button className="grid h-12 w-12 place-items-center" onClick={() => setQty((q) => Math.min(Math.max(1, book.stock), q + 1))} aria-label="Increase quantity"><Plus size={15} /></button>
                </div>
                <WishButton book={book} className="h-12 w-12 sm:order-last" />
                <button className="btn btn-gold h-12 basis-full sm:flex-1 sm:basis-auto" disabled={book.stock <= 0} onClick={() => addToCart(book, qty)}><ShoppingBag size={16} /> Add to cart</button>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <button className="btn btn-burgundy h-12" disabled={book.stock <= 0} onClick={() => { addToCart(book, qty); navigate('/checkout'); }}>Buy now</button>
                <button className="btn btn-ghost h-12 whitespace-nowrap px-3" onClick={() => openReader(book)}><BookOpen size={16} /> Read preview</button>
              </div>
              <ul className="mt-6 grid gap-3 text-xs text-mist sm:grid-cols-3">
                <li className="flex items-center gap-2"><Truck size={15} className="text-gold" /> Free delivery over ₹999</li>
                <li className="flex items-center gap-2"><Undo2 size={15} className="text-gold" /> 7-day easy returns</li>
                <li className="flex items-center gap-2"><ShieldCheck size={15} className="text-gold" /> Secure checkout</li>
              </ul>
            </FadeIn>

            <div className="mt-10">
              <div className="flex gap-1 border-b border-white/10" role="tablist">
                {(['description', 'details', 'reviews'] as const).map((t) => (
                  <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cx('relative px-4 py-3 text-sm font-semibold capitalize transition', tab === t ? 'text-ivory' : 'text-mist hover:text-ivory')}>
                    {t}{t === 'reviews' && ` (${book.reviewCount})`}
                    {tab === t && <motion.span layoutId="tab-line" className="absolute inset-x-0 -bottom-px h-0.5 bg-gold" />}
                  </button>
                ))}
              </div>
              <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="py-6">
                {tab === 'description' && (
                  <div className="space-y-4 text-[15px] leading-relaxed text-mist">
                    {(book.longDescription || book.description).split('\n\n').map((p, i) => <p key={i} className={i === 0 ? 'first-letter:float-left first-letter:mr-2 first-letter:font-display first-letter:text-6xl first-letter:leading-[0.8] first-letter:text-gold' : ''}>{p}</p>)}
                    {book.authorBio && <div className="mt-6 rounded-2xl border border-white/10 p-5"><p className="eyebrow mb-2">About {book.author}</p><p className="text-sm">{book.authorBio}</p></div>}
                  </div>
                )}
                {tab === 'details' && (
                  <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 text-sm">
                    {[
                      ['ISBN', book.isbn], ['Publisher', book.publisher], ['Language', book.language], ['Published', date(book.publishedAt)],
                      ['Pages', book.pages], ['Format', book.format], ['Available in', book.formats.join(', ')], ['Category', categoryName(book.categoryId)],
                    ].map(([k, v]) => (
                      <div key={k as string} className="bg-night p-4"><dt className="text-xs uppercase tracking-wider text-smoke">{k}</dt><dd className="mt-1 text-ivory">{v}</dd></div>
                    ))}
                  </dl>
                )}
                {tab === 'reviews' && <Reviews slug={book.slug} rating={book.rating} count={book.reviewCount} />}
              </motion.div>
            </div>
          </div>
        </div>
      </div>

      {related && related.length > 0 && (
        <section className="section py-24">
          <SectionHeading eyebrow="You may also love" title="Related books" />
          <div className="grid grid-cols-1 gap-5 min-[480px]:grid-cols-2 lg:grid-cols-4">
            {related.slice(0, 4).map((b, i) => <BookCard key={b.id} book={b} index={i} />)}
          </div>
        </section>
      )}
    </div>
  );
}

function Reviews({ slug, rating, count }: { slug: string; rating: number; count: number }) {
  const { data: reviews } = useQuery({ queryKey: ['reviews', slug], queryFn: () => api.reviews(slug) });
  const user = useAuth((s) => s.user);
  const qc = useQueryClient();
  const [form, setForm] = useState({ rating: 5, title: '', body: '' });
  const [hover, setHover] = useState(0);
  const m = useMutation({
    mutationFn: () => api.addReview(slug, form),
    onSuccess: () => { toast('Thank you for your review!'); setForm({ rating: 5, title: '', body: '' }); qc.invalidateQueries({ queryKey: ['reviews', slug] }); qc.invalidateQueries({ queryKey: ['book', slug] }); },
    onError: (e: Error) => toast('Could not post review', e.message, 'error'),
  });
  const dist = [5, 4, 3, 2, 1].map((s) => ({ s, n: reviews?.filter((r) => r.rating === s).length ?? 0 }));

  return (
    <div className="space-y-8">
      <div className="grid gap-6 rounded-3xl border border-white/10 p-6 sm:grid-cols-[auto_1fr]">
        <div className="text-center sm:pr-6"><p className="font-display text-6xl text-ivory">{rating.toFixed(1)}</p><Stars value={rating} /><p className="mt-1 text-xs text-mist">{count} reviews</p></div>
        <div className="space-y-1.5">
          {dist.map(({ s, n }) => (
            <div key={s} className="flex items-center gap-3 text-xs text-mist">
              <span className="w-3">{s}</span><Star size={11} className="text-gold" fill="currentColor" />
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10"><motion.div className="h-full bg-gold" initial={{ width: 0 }} animate={{ width: `${count ? (n / (reviews?.length || 1)) * 100 : 0}%` }} transition={{ duration: 0.8 }} /></div>
              <span className="w-5 text-right">{n}</span>
            </div>
          ))}
        </div>
      </div>

      {user ? (
        <form onSubmit={(e) => { e.preventDefault(); m.mutate(); }} className="space-y-3 rounded-3xl border border-white/10 p-6">
          <p className="font-display text-2xl">Write a review</p>
          <div className="flex gap-1" onMouseLeave={() => setHover(0)} role="radiogroup" aria-label="Your rating">
            {[1, 2, 3, 4, 5].map((s) => (
              <button type="button" key={s} role="radio" aria-checked={form.rating === s} aria-label={`${s} stars`} onMouseEnter={() => setHover(s)} onClick={() => setForm({ ...form, rating: s })}>
                <Star size={24} className={(hover || form.rating) >= s ? 'text-gold' : 'text-white/20'} fill="currentColor" strokeWidth={0} />
              </button>
            ))}
          </div>
          <input className="input" placeholder="Headline" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} maxLength={120} />
          <textarea className="input min-h-28" placeholder="What did you think?" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} required minLength={10} />
          <button className="btn btn-gold" disabled={m.isPending}>{m.isPending ? <Spinner /> : 'Post review'}</button>
        </form>
      ) : (
        <p className="rounded-2xl border border-white/10 p-5 text-sm text-mist"><Link to="/login" className="text-gold underline">Sign in</Link> to share your thoughts on this book.</p>
      )}

      <ul className="space-y-4">
        {reviews?.map((r, i) => (
          <motion.li key={r.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="rounded-3xl border border-white/[0.07] bg-white/[0.02] p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-burgundy to-navy-2 text-sm font-bold">{r.name[0]}</span>
                <div><p className="text-sm font-semibold text-ivory">{r.name}</p><p className="text-xs text-smoke">{date(r.createdAt)}</p></div>
              </div>
              <Stars value={r.rating} size={13} />
            </div>
            {r.title && <p className="mt-3 font-semibold text-ivory">{r.title}</p>}
            <p className="mt-1 text-sm leading-relaxed text-mist">{r.body}</p>
            {r.verified && <p className="mt-3 flex items-center gap-1 text-xs text-emerald-400"><BadgeCheck size={13} /> Verified purchase</p>}
          </motion.li>
        ))}
      </ul>
    </div>
  );
}
