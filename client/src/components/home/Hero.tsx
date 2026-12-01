import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowRight, BookOpen, Pause, Play, Sparkles } from 'lucide-react';
import type { Book } from '../../lib/types';
import { Magnetic } from '../ui/primitives';
import { useBook } from '../../hooks/queries';
import { scrollToEl } from '../layout/smoothScroll';
import { useReducedMotion } from '../../hooks/media';
import { BRAND } from '../../lib/format';
import { useUi } from '../../store/ui';
import type { HeroPhase } from '../three/HeroScene';

const HeroScene = lazy(() => import('../three/HeroScene'));

const HEADLINE = ['Every', 'Book', 'Opens', 'a', 'New', 'World.'];

export function Hero({ books }: { books: Book[] | undefined }) {
  const section = useRef<HTMLElement>(null);
  const scroll = useRef(0);
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<{ p: HeroPhase; spread: number }>({ p: 'closed', spread: 0 });
  const { data: featured } = useBook(books?.[0]?.slug);
  const openReader = useUi((s) => s.openReader);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!section.current) return;
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: section.current, start: 'top top', end: 'bottom top', scrub: true,
        onUpdate: (self) => { scroll.current = self.progress; },
      });
      gsap.to('[data-hero-copy]', { yPercent: -30, opacity: 0, ease: 'none', scrollTrigger: { trigger: section.current, start: 'top top', end: '70% top', scrub: true } });
    }, section);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={section} className="relative h-[max(100svh,900px)] w-full overflow-hidden sm:h-[max(100svh,1000px)] lg:h-[100svh] lg:min-h-[640px]" aria-label="Welcome">
      {/* warm reading-room backdrop: near-black with lamplight, no blue */}
      <div className="absolute inset-0 bg-[#0c0907]" />
      <div className="absolute inset-0" style={{ background: 'radial-gradient(55% 65% at 74% 46%, rgba(201,140,58,.26) 0%, rgba(122,35,53,.12) 38%, transparent 70%)' }} />
      <div className="absolute inset-0" style={{ background: 'radial-gradient(45% 50% at 8% 100%, rgba(122,35,53,.28), transparent 70%), radial-gradient(35% 40% at 0% 0%, rgba(212,175,55,.06), transparent 70%)' }} />
      <motion.div aria-hidden className="absolute right-[6%] top-1/2 hidden h-[78%] w-[46%] -translate-y-1/2 rounded-full bg-[#d4a04a]/10 blur-3xl lg:block"
        animate={{ opacity: phase.p === 'closed' ? 0.55 : 1, scale: phase.p === 'closed' ? 0.92 : 1.05 }} transition={{ duration: 1.6, ease: 'easeInOut' }} />
      <div aria-hidden className="absolute inset-0 opacity-[0.05]" style={{ backgroundImage: 'repeating-linear-gradient(0deg, rgba(255,240,220,.7) 0 1px, transparent 1px 34px)', maskImage: 'linear-gradient(90deg, black, transparent 55%)' }} />
      <div aria-hidden className="absolute inset-0" style={{ background: 'radial-gradient(120% 90% at 50% 40%, transparent 55%, rgba(0,0,0,.65) 100%)' }} />

      {featured && (
        <Suspense fallback={null}>
          <motion.div className="absolute inset-0" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.8, ease: [0.22, 1, 0.36, 1], delay: 0.4 }}>
            <HeroScene book={featured} scrollRef={scroll} onPhase={(p, spread) => setPhase({ p, spread })} paused={paused} onSelect={(b) => navigate(`/book/${b.slug}`)} />
          </motion.div>
        </Suspense>
      )}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ink to-transparent" />

      <div data-hero-copy className="section pointer-events-none relative z-10 flex h-full flex-col justify-start pt-28 sm:pt-32 lg:justify-center lg:pt-24">
        <div className="max-w-xl lg:max-w-[560px]">
          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.8 }} className="eyebrow mb-6 flex items-center gap-3">
            <Sparkles size={14} /> CSB IAS Academy · Official Bookstore
          </motion.p>
          <h1 className="font-display text-[clamp(40px,7vw,92px)] font-normal leading-[1] text-ivory" aria-label="Every Book Opens a New World.">
            {HEADLINE.map((w, i) => (
              <span key={i} className="inline-block overflow-hidden pb-[0.1em] align-bottom" aria-hidden>
                <motion.span
                  className={`inline-block ${w === 'New' || w === 'World.' ? 'text-gradient-gold italic' : ''}`}
                  initial={{ y: reduced ? 0 : '115%', rotate: reduced ? 0 : 6 }}
                  animate={{ y: '0%', rotate: 0 }}
                  transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1], delay: 0.6 + i * 0.09 }}
                >
                  {w}&nbsp;
                </motion.span>
              </span>
            ))}
          </h1>
          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.3, duration: 1 }} className="mt-6 max-w-md text-base leading-relaxed text-mist sm:text-lg">
            Nine subject books for the UPSC Civil Services and State Services examinations — published by CSB IAS Academy under the guidance of Smt. Bala Latha Madam.
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.5, duration: 1 }} className="pointer-events-auto mt-9 flex flex-wrap gap-3">
            <Magnetic className="btn btn-gold px-7 py-4" onClick={() => navigate('/shop')}>Explore Books <ArrowRight size={16} /></Magnetic>
            <Magnetic className="btn btn-ghost px-7 py-4" onClick={() => scrollToEl('#bestsellers')}>Discover Bestsellers</Magnetic>
          </motion.div>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.2 }} className="mt-10 hidden items-center gap-8 text-xs text-mist lg:flex">
            {BRAND.stats.map(([n, l]) => (
              <div key={l}><span className="block font-display text-3xl text-ivory">{n}</span>{l}</div>
            ))}
          </motion.div>
        </div>
      </div>

      {featured && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 2.4 }}
          className="absolute bottom-10 right-[8%] z-10 hidden items-center gap-4 rounded-full border border-white/10 bg-black/40 py-2 pl-5 pr-2 text-xs text-mist backdrop-blur lg:flex xl:right-[14%]">
          <span className="min-w-[210px]">
            <span className="block text-[10px] uppercase tracking-[0.25em] text-gold">Now previewing</span>
            <AnimatePresence mode="wait">
              <motion.span key={phase.p + phase.spread} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="block text-ivory">
                {featured.title} · {phase.p === 'reading' ? `pages ${phase.spread * 2 - 1}–${phase.spread * 2}` : phase.p === 'opening' ? 'opening' : phase.p === 'closing' ? 'closing' : 'cover'}
              </motion.span>
            </AnimatePresence>
          </span>
          <button onClick={() => setPaused((v) => !v)} aria-label={paused ? 'Play book animation' : 'Pause book animation'} aria-pressed={paused} className="grid h-8 w-8 place-items-center rounded-full border border-white/15 text-ivory hover:border-gold/60">{paused ? <Play size={13} /> : <Pause size={13} />}</button>
          <button onClick={() => openReader(featured)} className="btn btn-gold px-4 py-2 text-xs"><BookOpen size={14} /> Read preview</button>
        </motion.div>
      )}

      <motion.button
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.4 }}
        onClick={() => scrollToEl('#featured')}
        className="absolute bottom-8 left-1/2 z-10 hidden -translate-x-1/2 flex-col lg:flex items-center gap-3 text-[10px] uppercase tracking-[0.4em] text-mist"
        aria-label="Scroll to featured books"
      >
        Scroll
        <span className="relative flex h-12 w-7 justify-center rounded-full border border-white/25">
          <motion.span className="mt-2 h-2.5 w-1 rounded-full bg-gold" animate={{ y: [0, 18, 0], opacity: [1, 0.2, 1] }} transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }} />
        </span>
        <ArrowDown size={12} className="animate-bounce text-gold" />
      </motion.button>
    </section>
  );
}
