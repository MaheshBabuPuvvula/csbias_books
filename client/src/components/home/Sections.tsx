import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useScroll, useTransform, AnimatePresence } from 'framer-motion';
import { gsap } from 'gsap';
import { ArrowLeft, ArrowRight, Award, BadgePercent, BookMarked, Library, ShieldCheck, ShoppingBag, Truck, MousePointer2 } from 'lucide-react';
import type { Book, Category } from '../../lib/types';
import { BookCard, useAddToCart } from '../book/BookCard';
import { CssBook } from '../book/CssBook';
import { Byline, FadeIn, Price, Rating, SectionHeading } from '../ui/primitives';
import { categoryName, cx } from '../../lib/format';
import { useIsMobile } from '../../hooks/media';

/* ------------------------------------------------------------------ */
/* Featured                                                           */
/* ------------------------------------------------------------------ */

export function FeaturedBooks({ books }: { books: Book[] }) {
  return (
    <section id="featured" className="section py-24 lg:py-32">
      <SectionHeading
        eyebrow="Our books"
        title="The CSB IAS Academy collection"
        sub="Subject books for the Civil Services and State Services examinations, as taught in our Hyderabad and Vijayawada classrooms."
        action={<Link to="/shop?featured=true" className="btn btn-ghost">View collection <ArrowRight size={16} /></Link>}
      />
      <div className="grid grid-cols-1 gap-5 min-[480px]:grid-cols-2 lg:grid-cols-4">
        {books.slice(0, 8).map((b, i) => <BookCard key={b.id} book={b} index={i} />)}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Categories                                                         */
/* ------------------------------------------------------------------ */

function CategoryCard({ cat, index }: { cat: Category; index: number }) {
  const [hover, setHover] = useState(false);
  const preview = cat.preview ?? [];
  return (
    <motion.div initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-5%' }} transition={{ duration: 0.8, delay: (index % 4) * 0.07, ease: [0.22, 1, 0.36, 1] }}>
      <Link
        to={`/shop?category=${cat.id}`}
        onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)}
        className="group relative block h-[260px] overflow-hidden rounded-[28px] border border-white/[0.07] p-6 transition-colors duration-500 hover:border-gold/30"
        style={{ background: `linear-gradient(150deg, ${cat.color}55 0%, rgba(13,18,38,.9) 60%)` }}
      >
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full opacity-40 blur-3xl transition-opacity duration-700 group-hover:opacity-80" style={{ background: cat.color }} />
        <div className="relative z-10 flex h-full flex-col">
          <span className="text-[10px] font-semibold uppercase tracking-[0.3em] text-gold/80">{String(index + 1).padStart(2, '0')}</span>
          <h3 className="mt-2 max-w-[60%] font-display text-[28px] leading-[1.02] text-ivory">{cat.name}</h3>
          <p className="mt-2 max-w-[55%] text-xs leading-relaxed text-mist/80">{cat.description}</p>
          <span className="mt-auto inline-flex items-center gap-2 text-xs font-semibold text-ivory">
            {cat.count} books <ArrowRight size={14} className="transition-transform duration-500 group-hover:translate-x-1.5" />
          </span>
        </div>
        {/* fanned 3D book composition */}
        <div className="absolute bottom-[-12px] right-[-8px] h-[200px] w-[180px] [perspective:800px]">
          {preview.map((b, i) => (
            <motion.div key={b.id} className="absolute bottom-0" style={{ right: 20 + i * 34, zIndex: 3 - i }}
              animate={{ rotateZ: hover ? (i - 1) * -9 : (i - 1) * -3, y: hover ? -14 - (2 - i) * 6 : 0, x: hover ? (i - 1) * -10 : 0 }}
              transition={{ type: 'spring', stiffness: 180, damping: 16 }}
            >
              <CssBook book={b} width={74 - i * 4} rotateY={hover ? -20 : -32} shine={false} />
            </motion.div>
          ))}
        </div>
      </Link>
    </motion.div>
  );
}

export function Categories({ categories }: { categories: Category[] }) {
  return (
    <section className="section py-24 lg:py-32" id="categories">
      <SectionHeading eyebrow="Explore by subject" title="Every subject of the UPSC syllabus" sub="Nine books covering the core of the General Studies syllabus — from Indian Polity and Governance to Science & Technology and Indian Society." align="center" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {categories.map((c, i) => <CategoryCard key={c.id} cat={c} index={i} />)}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Bestsellers — 3D coverflow carousel                               */
/* ------------------------------------------------------------------ */

export function Bestsellers({ books }: { books: Book[] }) {
  const [active, setActive] = useState(Math.min(2, books.length - 1));
  const mobile = useIsMobile();
  const addToCart = useAddToCart();
  const navigate = useNavigate();
  const spacing = mobile ? 150 : 230;
  const go = (d: number) => setActive((a) => Math.max(0, Math.min(books.length - 1, a + d)));
  const current = books[active];

  useEffect(() => {
    const el = document.getElementById('bestsellers');
    const onKey = (e: KeyboardEvent) => {
      if (!el || !el.matches(':hover')) return;
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!current) return null;
  return (
    <section id="bestsellers" className="relative overflow-hidden py-24 lg:py-32">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-burgundy/[0.12] to-transparent" />
      <div className="section relative">
        <SectionHeading eyebrow="Bestsellers" title="Most ordered by aspirants" action={
          <div className="flex gap-2">
            <button onClick={() => go(-1)} disabled={active === 0} className="btn btn-ghost h-12 w-12 p-0" aria-label="Previous bestseller"><ArrowLeft size={18} /></button>
            <button onClick={() => go(1)} disabled={active === books.length - 1} className="btn btn-ghost h-12 w-12 p-0" aria-label="Next bestseller"><ArrowRight size={18} /></button>
          </div>
        } />
      </div>
      <motion.div
        className="relative mx-auto h-[380px] cursor-grab touch-pan-y select-none active:cursor-grabbing sm:h-[440px] [perspective:1400px]"
        onPanEnd={(_, info) => { if (Math.abs(info.offset.x) > 40) go(info.offset.x < 0 ? Math.ceil(-info.offset.x / spacing) : -Math.ceil(info.offset.x / spacing)); }}
      >
        <div className="absolute bottom-6 left-1/2 h-10 w-[70%] -translate-x-1/2 rounded-[50%] bg-black/50 blur-2xl" />
        {books.map((b, i) => {
          const o = i - active;
          const abs = Math.abs(o);
          if (abs > 5) return null;
          return (
            <motion.div
              key={b.id}
              className="absolute left-1/2 top-6 preserve-3d"
              style={{ zIndex: 50 - abs, marginLeft: mobile ? -75 : -95 }}
              animate={{ x: o * spacing * (abs > 1 ? 0.85 : 1), z: -abs * 140, rotateY: o === 0 ? -18 : o < 0 ? 42 : -62, scale: o === 0 ? 1.1 : 0.9, opacity: abs > 3 ? 0 : 1 - abs * 0.18 }}
              transition={{ type: 'spring', stiffness: 120, damping: 20 }}
              onClick={() => (o === 0 ? navigate(`/book/${b.slug}`) : setActive(i))}
            >
              <motion.div whileHover={{ rotateY: o === 0 ? 16 : 0, y: -10 }} transition={{ type: 'spring', stiffness: 160, damping: 14 }} className="preserve-3d">
                <CssBook book={b} width={mobile ? 150 : 190} rotateY={0} />
              </motion.div>
              {b.isBestseller && o === 0 && (
                <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute -right-4 -top-4 grid h-16 w-16 place-items-center rounded-full bg-gradient-to-br from-gold-soft to-gold-deep text-center text-[9px] font-bold uppercase leading-tight text-ink shadow-lg" style={{ transform: 'translateZ(60px)' }}>
                  <Award size={16} />#{active + 1}
                </motion.span>
              )}
            </motion.div>
          );
        })}
      </motion.div>
      <div className="section relative mt-4">
        <AnimatePresence mode="wait">
          <motion.div key={current.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.4 }} className="mx-auto flex max-w-xl flex-col items-center text-center">
            <p className="eyebrow">{categoryName(current.categoryId)} · No. {active + 1} bestseller</p>
            <Link to={`/book/${current.slug}`}><h3 className="mt-3 font-display text-4xl text-ivory hover:text-gold-soft sm:text-5xl">{current.title}</h3></Link>
            <p className="mt-1 text-sm text-mist"><Byline book={current} /></p>
            <div className="mt-3 text-sm"><Rating book={current} /></div>
            <div className="mt-5 flex items-center gap-4">
              <Price book={current} large />
              <button className="btn btn-gold" onClick={() => addToCart(current)}><ShoppingBag size={16} /> Add to cart</button>
            </div>
          </motion.div>
        </AnimatePresence>
        <div className="mt-8 flex justify-center gap-1.5">
          {books.map((b, i) => (
            <button key={b.id} onClick={() => setActive(i)} aria-label={`Show ${b.title}`} className={cx('h-1.5 rounded-full transition-all duration-500', i === active ? 'w-8 bg-gold' : 'w-1.5 bg-white/20 hover:bg-white/40')} />
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Scroll storytelling band                                            */
/* ------------------------------------------------------------------ */

export function StoryBand() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo('[data-word]', { opacity: 0.12 }, { opacity: 1, stagger: 0.08, ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top 75%', end: 'bottom 45%', scrub: true } });
    }, ref);
    return () => ctx.revert();
  }, []);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const x1 = useTransform(scrollYProgress, [0, 1], ['10%', '-30%']);
  const x2 = useTransform(scrollYProgress, [0, 1], ['-30%', '5%']);
  const text = 'Everything you need for UPSC success, under one roof — expert guidance, comprehensive study materials, regular test series and personal mentorship.';
  return (
    <section ref={ref} className="relative overflow-hidden py-28 lg:py-40">
      <motion.p style={{ x: x1 }} aria-hidden className="pointer-events-none whitespace-nowrap font-display text-[16vw] italic leading-none text-white/[0.03]">prelims · mains · interview ·</motion.p>
      <div className="section relative -my-[6vw]">
        <p className="mx-auto max-w-5xl text-center font-display text-[clamp(30px,5vw,68px)] leading-[1.1] text-ivory">
          {text.split(' ').map((w, i) => <span key={i} data-word className="inline-block">{w}&nbsp;</span>)}
        </p>
        <p className="mt-8 text-center text-xs uppercase tracking-[0.4em] text-gold">— CSB IAS Academy, Hyderabad & Vijayawada</p>
      </div>
      <motion.p style={{ x: x2 }} aria-hidden className="pointer-events-none whitespace-nowrap font-display text-[16vw] italic leading-none text-white/[0.03]">polity · economy · ethics · essay ·</motion.p>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* New arrivals — pinned horizontal scroll on desktop                 */
/* ------------------------------------------------------------------ */

export function NewArrivals({ books }: { books: Book[] }) {
  const wrap = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const mobile = useIsMobile();
  useEffect(() => {
    if (mobile || !wrap.current || !track.current) return;
    const ctx = gsap.context(() => {
      const distance = () => Math.max(0, track.current!.scrollWidth - window.innerWidth + 80);
      gsap.to(track.current, {
        x: () => -distance(), ease: 'none',
        scrollTrigger: { trigger: wrap.current, start: 'top top', end: () => `+=${distance()}`, pin: true, scrub: 1, invalidateOnRefresh: true },
      });
    }, wrap);
    return () => ctx.revert();
  }, [mobile, books.length]);

  return (
    <section ref={wrap} className="relative overflow-hidden py-20 lg:flex lg:h-screen lg:flex-col lg:justify-center lg:py-0">
      <div className="section">
        <SectionHeading eyebrow="New arrivals" title="2026 editions" sub="The latest editions of the academy's subject books, written for the current exam pattern." action={<Link to="/shop?isNew=true&sort=newest" className="btn btn-ghost">All new releases <ArrowRight size={16} /></Link>} />
      </div>
      <div ref={track} className={cx('flex gap-5 px-5 sm:px-8 lg:px-12', mobile && 'no-scrollbar snap-x snap-mandatory overflow-x-auto pb-4')} data-lenis-prevent-wheel={mobile || undefined}>
        {books.map((b, i) => (
          <div key={b.id} className="w-[260px] shrink-0 snap-start sm:w-[290px]"><BookCard book={b} index={i} /></div>
        ))}
        <Link to="/shop?isNew=true" className="glass flex w-[260px] shrink-0 flex-col items-center justify-center gap-4 rounded-[28px] text-center sm:w-[290px]">
          <span className="grid h-16 w-16 place-items-center rounded-full border border-gold/40 text-gold"><ArrowRight /></span>
          <span className="font-display text-3xl">See every<br />new release</span>
        </Link>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Why choose us                                                       */
/* ------------------------------------------------------------------ */

const FEATURES = [
  { icon: Library, title: 'Expert Guidance', body: 'Prepared under the guidance of Smt. Bala Latha Madam, Director of CSB IAS Academy.' },
  { icon: BookMarked, title: 'Exam-Oriented Content', body: 'Aligned with the latest UPSC pattern, with previous-year questions and practice in every chapter.' },
  { icon: BadgePercent, title: 'Complete Core Syllabus', body: 'Nine books spanning Polity, History, Geography, Economy, Environment, Science and Society.' },
  { icon: MousePointer2, title: 'Mentor Support', body: 'Not sure what to read next? Our mentors help you choose the right books for your stage.' },
  { icon: ShieldCheck, title: 'Secure Online Payments', body: 'Pay safely with Razorpay — UPI, cards, wallets and netbanking.' },
  { icon: Truck, title: 'Fast Delivery', body: 'Dispatched within 24 hours across India, with free delivery on orders over ₹999.' },
];

export function WhyUs() {
  return (
    <section className="section py-24 lg:py-32">
      <SectionHeading eyebrow="Why choose us" title="Why aspirants trust CSB IAS Academy" align="center" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((f, i) => (
          <FadeIn key={f.title} delay={(i % 3) * 0.1}>
            <motion.div whileHover={{ y: -6 }} className="group relative h-full overflow-hidden rounded-[28px] border border-white/[0.07] bg-white/[0.025] p-8 transition-colors duration-500 hover:border-gold/30">
              <div className="absolute -right-16 -top-16 h-40 w-40 rounded-full bg-gold/10 opacity-0 blur-3xl transition-opacity duration-700 group-hover:opacity-100" />
              <motion.div className="mb-6 grid h-14 w-14 place-items-center rounded-2xl border border-gold/25 bg-gradient-to-br from-gold/20 to-transparent text-gold" whileHover={{ rotate: -8, scale: 1.08 }}>
                <f.icon size={24} strokeWidth={1.6} />
              </motion.div>
              <h3 className="font-display text-2xl text-ivory">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-mist">{f.body}</p>
              <span className="absolute bottom-6 right-8 font-display text-6xl text-white/[0.04]">0{i + 1}</span>
            </motion.div>
          </FadeIn>
        ))}
      </div>
    </section>
  );
}
