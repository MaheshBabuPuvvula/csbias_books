import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Grid3X3, List, Search, SlidersHorizontal, X, BookX } from 'lucide-react';
import { useAuthors, useBooks, useCategories } from '../hooks/queries';
import { BookCard } from '../components/book/BookCard';
import { Empty, RevealText, Stars } from '../components/ui/primitives';
import { categoryName, cx } from '../lib/format';
import { lockScroll, unlockScroll, scrollToTop } from '../components/layout/smoothScroll';
import { ApiDown } from '../components/ui/ApiDown';

const SORTS = [
  ['popularity', 'Most popular'], ['newest', 'Newest'], ['rating', 'Highest rated'],
  ['price-asc', 'Price: low to high'], ['price-desc', 'Price: high to low'], ['title', 'Title A–Z'],
];
const PRICE_MAX = 1500;

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const get = (k: string) => params.get(k) ?? '';
  const view = (get('view') || 'grid') as 'grid' | 'list';
  const page = Number(get('page') || 1);
  const [q, setQ] = useState(get('q'));

  const set = (patch: Record<string, string | null>, resetPage = true) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) (v ? next.set(k, v) : next.delete(k));
    if (resetPage && !('page' in patch)) next.delete('page');
    setParams(next, { replace: true });
  };

  useEffect(() => { setQ(get('q')); }, [params.get('q')]); // eslint-disable-line
  useEffect(() => { const t = setTimeout(() => q !== get('q') && set({ q: q || null }), 350); return () => clearTimeout(t); }, [q]); // eslint-disable-line
  useEffect(() => { if (filtersOpen) { lockScroll(); return () => unlockScroll(); } }, [filtersOpen]);

  const query = useMemo(() => ({
    q: get('q') || undefined, category: get('category') || undefined, author: get('author') || undefined,
    minPrice: get('minPrice') ? Number(get('minPrice')) : undefined, maxPrice: get('maxPrice') ? Number(get('maxPrice')) : undefined,
    minRating: get('minRating') ? Number(get('minRating')) : undefined, bestseller: get('bestseller') === 'true', isNew: get('isNew') === 'true',
    discount: get('discount') === 'true', featured: get('featured') === 'true', sort: get('sort') || 'popularity', page, limit: 12,
  }), [params]); // eslint-disable-line

  const { data, isLoading, error, isFetching } = useBooks(query);
  const { data: categories } = useCategories();
  const { data: authors } = useAuthors();

  const toggleList = (key: string, id: string) => {
    const cur = get(key).split(',').filter(Boolean);
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    set({ [key]: next.join(',') || null });
  };

  const activeChips: [string, string, () => void][] = [];
  get('category').split(',').filter(Boolean).forEach((c) => activeChips.push([c, categoryName(c), () => toggleList('category', c)]));
  get('author').split(',').filter(Boolean).forEach((a) => activeChips.push([a, authors?.find((x) => x.id === a)?.name ?? a, () => toggleList('author', a)]));
  if (get('bestseller')) activeChips.push(['bs', 'Bestsellers', () => set({ bestseller: null })]);
  if (get('isNew')) activeChips.push(['new', 'New arrivals', () => set({ isNew: null })]);
  if (get('discount')) activeChips.push(['disc', 'On offer', () => set({ discount: null })]);
  if (get('featured')) activeChips.push(['feat', 'Featured', () => set({ featured: null })]);
  if (get('minRating')) activeChips.push(['rt', `${get('minRating')}★ & up`, () => set({ minRating: null })]);
  if (get('minPrice') || get('maxPrice')) activeChips.push(['pr', `₹${get('minPrice') || 0} – ₹${get('maxPrice') || PRICE_MAX}`, () => set({ minPrice: null, maxPrice: null })]);
  if (get('q')) activeChips.push(['q', `“${get('q')}”`, () => { setQ(''); set({ q: null }); }]);

  const heading = get('bestseller') ? 'Bestsellers' : get('isNew') ? 'New Arrivals' : get('discount') ? 'Offers & Deals' : get('category') && !get('category').includes(',') ? categoryName(get('category')) : 'UPSC Study Materials';

  const filters = (
    <div className="space-y-8">
      <FilterGroup title="Collections">
        {[['bestseller', 'Bestsellers'], ['isNew', 'New arrivals'], ['discount', 'On offer'], ['featured', 'Editor\'s picks']].map(([k, label]) => (
          <Check key={k} label={label} checked={get(k) === 'true'} onChange={() => set({ [k]: get(k) === 'true' ? null : 'true' })} />
        ))}
      </FilterGroup>
      <FilterGroup title="Category">
        {categories?.map((c) => <Check key={c.id} label={c.name} count={c.count} checked={get('category').split(',').includes(c.id)} onChange={() => toggleList('category', c.id)} />)}
      </FilterGroup>
      <FilterGroup title="Price">
        <PriceRange min={Number(get('minPrice') || 0)} max={Number(get('maxPrice') || PRICE_MAX)} onChange={(a, b) => set({ minPrice: a > 0 ? String(a) : null, maxPrice: b < PRICE_MAX ? String(b) : null })} />
      </FilterGroup>
      <FilterGroup title="Rating">
        {[4.5, 4, 3.5].map((r) => (
          <button key={r} onClick={() => set({ minRating: get('minRating') === String(r) ? null : String(r) })} className={cx('flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm transition', get('minRating') === String(r) ? 'bg-gold/15 text-ivory' : 'text-mist hover:bg-white/5')}>
            <Stars value={r} size={13} /> {r}+
          </button>
        ))}
      </FilterGroup>
      <FilterGroup title="Author">
        <div className="max-h-56 space-y-1 overflow-y-auto pr-2" data-lenis-prevent>
          {authors?.map((a) => <Check key={a.id} label={a.name} count={a.count} checked={get('author').split(',').includes(a.id)} onChange={() => toggleList('author', a.id)} />)}
        </div>
      </FilterGroup>
    </div>
  );

  if (error) return <ApiDown error={error as Error} />;

  return (
    <div className="section pb-10 pt-32">
      <header className="mb-10">
        <p className="eyebrow mb-4">Shop · {data?.total ?? '—'} books</p>
        <RevealText key={heading} text={heading} as="h1" className="font-display text-5xl text-ivory sm:text-7xl" />
      </header>

      <div className="z-30 -mx-2 mb-8 flex flex-wrap items-center gap-3 rounded-2xl px-2 py-3 lg:sticky lg:top-[88px] lg:bg-ink/85 lg:backdrop-blur-xl">
        <div className="relative min-w-[200px] flex-1">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-smoke" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by title, author or ISBN" className="input h-12 rounded-full pl-11" aria-label="Search books" />
        </div>
        <button onClick={() => setFiltersOpen(true)} className="btn btn-ghost h-12 lg:hidden"><SlidersHorizontal size={16} /> Filters{activeChips.length ? ` (${activeChips.length})` : ''}</button>
        <select value={get('sort') || 'popularity'} onChange={(e) => set({ sort: e.target.value })} className="input h-12 w-auto cursor-pointer rounded-full pr-10" aria-label="Sort books">
          {SORTS.map(([v, l]) => <option key={v} value={v} className="bg-night">{l}</option>)}
        </select>
        <div className="flex rounded-full border border-white/10 bg-white/5 p-1" role="group" aria-label="View">
          {(['grid', 'list'] as const).map((v) => (
            <button key={v} onClick={() => set({ view: v === 'grid' ? null : v }, false)} aria-pressed={view === v} aria-label={`${v} view`} className={cx('relative grid h-10 w-10 place-items-center rounded-full transition', view === v ? 'text-ink' : 'text-mist')}>
              {view === v && <motion.span layoutId="view-pill" className="absolute inset-0 rounded-full bg-gold" />}
              <span className="relative">{v === 'grid' ? <Grid3X3 size={16} /> : <List size={16} />}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-10 lg:grid-cols-[250px_1fr]">
        <aside className="hidden lg:block" aria-label="Filters">{filters}</aside>
        <div>
          {activeChips.length > 0 && (
            <div className="mb-6 flex flex-wrap items-center gap-2">
              {activeChips.map(([k, label, remove]) => (
                <motion.button layout key={k} onClick={remove} className="flex items-center gap-1.5 rounded-full border border-gold/30 bg-gold/10 px-3 py-1.5 text-xs text-gold-soft hover:bg-gold/20">{label}<X size={12} /></motion.button>
              ))}
              <button onClick={() => { setQ(''); setParams({}, { replace: true }); }} className="px-2 text-xs text-mist underline hover:text-ivory">Clear all</button>
            </div>
          )}
          {isLoading ? (
            <div className="grid grid-cols-1 gap-5 min-[480px]:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <div key={i} className="skeleton h-[440px] rounded-[28px]" />)}</div>
          ) : data && data.items.length === 0 ? (
            <Empty icon={<BookX size={32} />} title="No books found" body="Try removing a filter or searching for something else." action={<button className="btn btn-gold" onClick={() => setParams({})}>Reset filters</button>} />
          ) : (
            <motion.div className={cx('transition-opacity', isFetching && 'opacity-60')}>
              <AnimatePresence mode="popLayout">
                <motion.div key={view + JSON.stringify(query)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className={view === 'grid' ? 'grid grid-cols-1 gap-5 min-[480px]:grid-cols-2 xl:grid-cols-3' : 'space-y-4'}>
                  {data?.items.map((b, i) => <BookCard key={b.id} book={b} index={i} layout={view} />)}
                </motion.div>
              </AnimatePresence>
            </motion.div>
          )}
          {data && data.pages > 1 && (
            <nav className="mt-12 flex justify-center gap-2" aria-label="Pagination">
              {Array.from({ length: data.pages }, (_, i) => i + 1).map((p) => (
                <button key={p} onClick={() => { set({ page: p === 1 ? null : String(p) }, false); scrollToTop(false); }} aria-current={p === page ? 'page' : undefined}
                  className={cx('h-11 w-11 rounded-full text-sm font-semibold transition', p === page ? 'bg-gold text-ink' : 'border border-white/10 text-mist hover:border-gold/50 hover:text-ivory')}>{p}</button>
              ))}
            </nav>
          )}
        </div>
      </div>

      {createPortal(<AnimatePresence>
        {filtersOpen && (
          <motion.div className="fixed inset-0 z-[75] lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-ink/70" onClick={() => setFiltersOpen(false)} />
            <motion.div className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-[32px] border-t border-white/10 bg-night p-6" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', stiffness: 260, damping: 30 }} data-lenis-prevent>
              <div className="mx-auto mb-6 h-1 w-12 rounded-full bg-white/20" />
              <div className="mb-6 flex items-center justify-between"><h2 className="font-display text-3xl">Filters</h2><button onClick={() => setFiltersOpen(false)} aria-label="Close filters"><X /></button></div>
              {filters}
              <button className="btn btn-gold sticky bottom-0 mt-8 w-full" onClick={() => setFiltersOpen(false)}>Show {data?.total ?? ''} books</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>, document.body)}
    </div>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-3 text-[11px] font-semibold uppercase tracking-[0.25em] text-gold">{title}</legend>
      <div className="space-y-1">{children}</div>
    </fieldset>
  );
}

function Check({ label, checked, onChange, count }: { label: string; checked: boolean; onChange: () => void; count?: number }) {
  return (
    <label className={cx('flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm transition', checked ? 'bg-gold/10 text-ivory' : 'text-mist hover:bg-white/5 hover:text-ivory')}>
      <input type="checkbox" checked={checked} onChange={onChange} className="peer sr-only" />
      <span className={cx('grid h-4 w-4 shrink-0 place-items-center rounded border transition peer-focus-visible:ring-2 peer-focus-visible:ring-gold', checked ? 'border-gold bg-gold' : 'border-white/25')}>
        {checked && <svg viewBox="0 0 12 12" className="h-3 w-3 text-ink"><path d="M2.5 6.2 5 8.5l4.5-5" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>}
      </span>
      <span className="flex-1 truncate">{label}</span>
      {count !== undefined && <span className="text-xs text-smoke">{count}</span>}
    </label>
  );
}

function PriceRange({ min, max, onChange }: { min: number; max: number; onChange: (a: number, b: number) => void }) {
  const [a, setA] = useState(min);
  const [b, setB] = useState(max);
  useEffect(() => { setA(min); setB(max); }, [min, max]);
  useEffect(() => { const t = setTimeout(() => (a !== min || b !== max) && onChange(a, b), 400); return () => clearTimeout(t); }, [a, b]); // eslint-disable-line
  return (
    <div className="px-1">
      <div className="relative h-8">
        <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-white/10" />
        <div className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-gold" style={{ left: `${(a / PRICE_MAX) * 100}%`, right: `${100 - (b / PRICE_MAX) * 100}%` }} />
        <input type="range" min={0} max={PRICE_MAX} step={50} value={a} onChange={(e) => setA(Math.min(Number(e.target.value), b - 50))} aria-label="Minimum price" className="range-thumb pointer-events-none absolute inset-0 w-full appearance-none bg-transparent" />
        <input type="range" min={0} max={PRICE_MAX} step={50} value={b} onChange={(e) => setB(Math.max(Number(e.target.value), a + 50))} aria-label="Maximum price" className="range-thumb pointer-events-none absolute inset-0 w-full appearance-none bg-transparent" />
      </div>
      <div className="mt-2 flex justify-between text-xs text-mist"><span>₹{a}</span><span>₹{b}{b >= PRICE_MAX ? '+' : ''}</span></div>
    </div>
  );
}
