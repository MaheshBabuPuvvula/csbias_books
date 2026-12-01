import { useMemo, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { ChevronDown, ChevronUp, Search } from 'lucide-react';
import { cx } from '../lib/format';

export function PageHeader({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-4xl text-ivory">{title}</h1>
        {sub && <p className="mt-1 text-sm text-mist">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function Panel({ title, children, className, action }: { title?: string; children: ReactNode; className?: string; action?: ReactNode }) {
  return (
    <section className={cx('rounded-3xl border border-white/[0.07] bg-white/[0.025] p-5 sm:p-6', className)}>
      {(title || action) && <div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-sm font-semibold text-ivory">{title}</h2>{action}</div>}
      {children}
    </section>
  );
}

export function Stat({ label, value, icon, hint, tone = 'gold', index = 0 }: { label: string; value: string; icon: ReactNode; hint?: string; tone?: 'gold' | 'burgundy' | 'ivory'; index?: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.06 }}
      className="relative overflow-hidden rounded-3xl border border-white/[0.07] bg-white/[0.025] p-5">
      <div className={cx('absolute -right-8 -top-8 h-28 w-28 rounded-full blur-2xl', tone === 'gold' ? 'bg-gold/15' : tone === 'burgundy' ? 'bg-burgundy/30' : 'bg-white/10')} />
      <div className="relative flex items-start justify-between">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-mist">{label}</p>
        <span className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 text-gold">{icon}</span>
      </div>
      <p className="relative mt-3 font-display text-4xl text-ivory">{value}</p>
      {hint && <p className="relative mt-1 text-xs text-smoke">{hint}</p>}
    </motion.div>
  );
}

const TONES: Record<string, string> = {
  pending: 'bg-amber-400/10 text-amber-300', confirmed: 'bg-sky-400/10 text-sky-300', processing: 'bg-indigo-400/10 text-indigo-300',
  shipped: 'bg-violet-400/10 text-violet-300', delivered: 'bg-emerald-400/10 text-emerald-300', cancelled: 'bg-red-400/10 text-red-300',
  paid: 'bg-emerald-400/10 text-emerald-300', active: 'bg-emerald-400/10 text-emerald-300', blocked: 'bg-red-400/10 text-red-300',
  approved: 'bg-emerald-400/10 text-emerald-300', hidden: 'bg-white/10 text-mist', admin: 'bg-gold/15 text-gold-soft', customer: 'bg-white/10 text-mist',
};
export function Badge({ children, tone }: { children: ReactNode; tone?: string }) {
  return <span className={cx('inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize', TONES[tone ?? String(children)] ?? 'bg-white/10 text-mist')}>{children}</span>;
}

export interface Column<T> { key: string; label: string; render: (row: T) => ReactNode; sort?: (row: T) => string | number; className?: string }

/** Searchable, sortable table that collapses to cards on small screens. */
export function DataTable<T extends { id: string }>({ rows, columns, search, empty = 'Nothing here yet.', pageSize = 12 }: {
  rows: T[]; columns: Column<T>[]; search?: (row: T) => string; empty?: string; pageSize?: number;
}) {
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null);
  const [page, setPage] = useState(1);
  const filtered = useMemo(() => {
    let r = q && search ? rows.filter((x) => search(x).toLowerCase().includes(q.toLowerCase())) : rows;
    const col = sort && columns.find((c) => c.key === sort.key);
    if (col?.sort) r = [...r].sort((a, b) => { const x = col.sort!(a), y = col.sort!(b); return (x > y ? 1 : x < y ? -1 : 0) * sort!.dir; });
    return r;
  }, [rows, q, sort, columns, search]);
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const view = filtered.slice((page - 1) * pageSize, page * pageSize);
  return (
    <div>
      {search && (
        <div className="relative mb-4 max-w-sm">
          <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-smoke" />
          <input className="input h-11 rounded-full pl-10" placeholder="Search…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} aria-label="Search table" />
        </div>
      )}
      <div className="hidden overflow-x-auto rounded-2xl border border-white/[0.07] md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-white/[0.03] text-[11px] uppercase tracking-wider text-smoke">
            <tr>{columns.map((c) => (
              <th key={c.key} className={cx('px-4 py-3 font-semibold', c.className)}>
                {c.sort ? (
                  <button className="flex items-center gap-1 hover:text-ivory" onClick={() => setSort((s) => (s?.key === c.key ? { key: c.key, dir: (s.dir * -1) as 1 | -1 } : { key: c.key, dir: 1 }))}>
                    {c.label}{sort?.key === c.key && (sort.dir === 1 ? <ChevronUp size={12} /> : <ChevronDown size={12} />)}
                  </button>
                ) : c.label}
              </th>
            ))}</tr>
          </thead>
          <tbody>
            {view.map((r) => (
              <tr key={r.id} className="border-t border-white/[0.05] transition hover:bg-white/[0.025]">
                {columns.map((c) => <td key={c.key} className={cx('px-4 py-3 align-middle', c.className)}>{c.render(r)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="space-y-3 md:hidden">
        {view.map((r) => (
          <div key={r.id} className="space-y-2 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 text-sm">
            {columns.map((c) => <div key={c.key} className="flex items-center justify-between gap-3"><span className="text-xs text-smoke">{c.label}</span><span className="min-w-0 text-right">{c.render(r)}</span></div>)}
          </div>
        ))}
      </div>
      {!filtered.length && <p className="py-10 text-center text-sm text-mist">{empty}</p>}
      {pages > 1 && (
        <div className="mt-4 flex items-center justify-between text-xs text-mist">
          <span>{filtered.length} rows</span>
          <div className="flex gap-1">
            {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
              <button key={p} onClick={() => setPage(p)} className={cx('h-8 w-8 rounded-full', p === page ? 'bg-gold text-ink' : 'hover:bg-white/10')}>{p}</button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={cx('relative h-6 w-11 rounded-full transition', on ? 'bg-gold' : 'bg-white/15')}>
      <motion.span layout className={cx('absolute top-1 h-4 w-4 rounded-full bg-ivory shadow', on ? 'right-1' : 'left-1')} transition={{ type: 'spring', stiffness: 500, damping: 30 }} />
    </button>
  );
}
