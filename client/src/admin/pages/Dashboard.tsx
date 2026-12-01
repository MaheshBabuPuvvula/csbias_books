import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle, BookCopy, IndianRupee, ShoppingCart, Users } from 'lucide-react';
import { api } from '../../lib/api';
import { money, date } from '../../lib/format';
import { Badge, PageHeader, Panel, Stat } from '../ui';
import { Spinner } from '../../components/ui/primitives';
import { CoverImage } from '../../components/book/CssBook';
import type { Book } from '../../lib/types';

const GOLD = '#d4af37';
const AXIS = { stroke: 'rgba(255,255,255,.12)', tick: { fill: '#8a90ab', fontSize: 11 }, tickLine: false };

function ChartTip({ active, payload, label, fmt }: { active?: boolean; payload?: { value: number }[]; label?: string; fmt: (v: number) => string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-white/10 bg-night/95 px-3 py-2 text-xs shadow-xl backdrop-blur">
      <p className="text-mist">{label}</p>
      <p className="mt-0.5 font-semibold text-ivory">{fmt(payload[0].value)}</p>
    </div>
  );
}

export default function Dashboard() {
  const { data, isLoading } = useQuery({ queryKey: ['admin-stats'], queryFn: api.admin.stats });
  if (isLoading || !data) return <Spinner className="h-8 w-8 text-gold" />;
  const sales = data.sales.map((s) => ({ ...s, label: date(s.date, { day: 'numeric', month: 'short' }) }));
  const last30 = data.sales.reduce((s, d) => s + d.revenue, 0);
  const statusOrder = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
  const status = statusOrder.map((s) => ({ status: s, count: data.byStatus.find((b) => b.status === s)?.count ?? 0 }));

  return (
    <>
      <PageHeader title="Dashboard" sub="A live look at how the bookstore is doing." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat index={0} label="Total sales" value={money(data.totalSales)} icon={<IndianRupee size={16} />} hint={`${money(last30)} in the last 30 days`} />
        <Stat index={1} label="Total orders" value={String(data.totalOrders)} icon={<ShoppingCart size={16} />} hint={`Avg. order ${money(data.avgOrderValue)}`} tone="burgundy" />
        <Stat index={2} label="Customers" value={String(data.totalCustomers)} icon={<Users size={16} />} hint="Registered accounts" tone="ivory" />
        <Stat index={3} label="Books" value={String(data.totalBooks)} icon={<BookCopy size={16} />} hint={`${data.lowStock.length} low on stock`} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Panel title="Revenue · last 30 days" className="xl:col-span-2">
          <div className="h-72" role="img" aria-label={`Revenue over the last 30 days, total ${money(last30)}`}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sales} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="rev" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={GOLD} stopOpacity={0.35} /><stop offset="1" stopColor={GOLD} stopOpacity={0} /></linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="rgba(255,255,255,.05)" />
                <XAxis dataKey="label" {...AXIS} interval={4} />
                <YAxis {...AXIS} width={56} tickFormatter={(v) => `₹${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`} axisLine={false} />
                <Tooltip content={<ChartTip fmt={money} />} cursor={{ stroke: 'rgba(255,255,255,.25)', strokeWidth: 1 }} />
                <Area type="monotone" dataKey="revenue" stroke={GOLD} strokeWidth={2} fill="url(#rev)" activeDot={{ r: 5, stroke: '#0d1226', strokeWidth: 2, fill: GOLD }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Orders by status">
          <div className="h-72" role="img" aria-label="Orders by status">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={status} layout="vertical" margin={{ left: 8, right: 16 }}>
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="status" {...AXIS} axisLine={false} width={80} tickFormatter={(s) => s[0].toUpperCase() + s.slice(1)} />
                <Tooltip content={<ChartTip fmt={(v) => `${v} orders`} />} cursor={{ fill: 'rgba(255,255,255,.04)' }} />
                <Bar dataKey="count" fill={GOLD} radius={[0, 4, 4, 0]} barSize={14} label={{ position: 'right', fill: '#c9cde0', fontSize: 11 }} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Panel title="Revenue by category" className="xl:col-span-2">
          <div className="h-80" role="img" aria-label="Revenue by category">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.catSales.slice(0, 8)} layout="vertical" margin={{ left: 8, right: 40 }}>
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="name" {...AXIS} axisLine={false} width={130} />
                <Tooltip content={<ChartTip fmt={money} />} cursor={{ fill: 'rgba(255,255,255,.04)' }} />
                <Bar dataKey="revenue" fill="#b98d2c" radius={[0, 4, 4, 0]} barSize={16} label={{ position: 'right', fill: '#c9cde0', fontSize: 11, formatter: (v: unknown) => money(Number(v)) }} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Low stock alerts" action={<Link to="/admin/inventory" className="text-xs text-gold hover:underline">Manage</Link>}>
          {data.lowStock.length === 0 ? <p className="text-sm text-mist">All books are well stocked.</p> : (
            <ul className="space-y-3">
              {data.lowStock.slice(0, 7).map((b) => (
                <li key={b.id} className="flex items-center gap-3">
                  <span className="h-12 w-8 shrink-0 overflow-hidden rounded-[2px]"><CoverImage book={b as unknown as Book} /></span>
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm">{b.title}</span><span className="text-xs text-smoke">{b.author}</span></span>
                  <span className={`flex items-center gap-1 text-xs font-semibold ${b.stock <= 3 ? 'text-red-300' : 'text-amber-300'}`}><AlertTriangle size={12} />{b.stock} left</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Panel title="Recent orders" className="xl:col-span-2" action={<Link to="/admin/orders" className="text-xs text-gold hover:underline">View all</Link>}>
          <ul className="divide-y divide-white/[0.05]">
            {data.recentOrders.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <span><span className="font-semibold">{o.id}</span><span className="ml-2 text-mist">{o.customer.name}</span></span>
                <span className="flex items-center gap-3"><span className="text-xs text-smoke">{date(o.createdAt)}</span><Badge>{o.status}</Badge><span className="w-20 text-right">{money(o.total)}</span></span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Top sellers">
          <ol className="space-y-3">
            {data.topBooks.map((b, i) => (
              <li key={b.id} className="flex items-center gap-3 text-sm">
                <span className="w-5 font-display text-xl text-gold">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate">{b.title}</span>
                <span className="text-xs text-mist">{b.qty} sold</span>
              </li>
            ))}
          </ol>
        </Panel>
      </div>
    </>
  );
}
