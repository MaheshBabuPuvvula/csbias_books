import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye } from 'lucide-react';
import { api } from '../../lib/api';
import type { Order } from '../../lib/types';
import { cx, date, money } from '../../lib/format';
import { Badge, DataTable, PageHeader, Panel } from '../ui';
import { Modal } from '../../components/ui/primitives';
import { toast } from '../../store/ui';

const STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
const dt = (iso: string) => new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

export default function OrdersAdmin() {
  const { data } = useQuery({ queryKey: ['admin-orders'], queryFn: api.admin.orders });
  const [filter, setFilter] = useState('all');
  const [view, setView] = useState<Order | null>(null);
  const qc = useQueryClient();
  const update = useMutation({
    mutationFn: ({ id, ...b }: { id: string; status?: string; trackingNumber?: string }) => api.admin.updateOrder(id, b),
    onSuccess: (o) => { toast('Order updated', `${o.id} → ${o.status}`); qc.invalidateQueries(); setView((v) => (v?.id === o.id ? o : v)); },
  });
  const rows = (data ?? []).filter((o) => filter === 'all' || o.status === filter);
  return (
    <>
      <PageHeader title="Orders" sub={`${data?.length ?? 0} orders in total`} />
      <div className="mb-4 flex flex-wrap gap-2">
        {['all', ...STATUSES].map((s) => (
          <button key={s} onClick={() => setFilter(s)} className={cx('rounded-full px-4 py-1.5 text-xs font-semibold capitalize transition', filter === s ? 'bg-gold text-ink' : 'bg-white/5 text-mist hover:text-ivory')}>
            {s} {s !== 'all' && <span className="opacity-60">({data?.filter((o) => o.status === s).length ?? 0})</span>}
          </button>
        ))}
      </div>
      <Panel>
        <DataTable<Order> rows={rows} search={(o) => `${o.id} ${o.customer.name} ${o.email}`} columns={[
          { key: 'id', label: 'Order', sort: (o) => o.createdAt, render: (o) => <span><span className="font-semibold">{o.id}</span><span className="block text-xs text-smoke">{date(o.createdAt)}</span></span> },
          { key: 'c', label: 'Customer', sort: (o) => o.customer.name, render: (o) => <span><span className="block">{o.customer.name}</span><span className="text-xs text-smoke">{o.email}</span></span> },
          { key: 'items', label: 'Items', render: (o) => o.items.reduce((s, i) => s + i.quantity, 0) },
          { key: 'total', label: 'Total', sort: (o) => o.total, render: (o) => money(o.total) },
          { key: 'pay', label: 'Payment', render: (o) => <span className="text-xs"><span className="uppercase text-mist">{o.payment.method}</span> · <Badge tone={o.payment.status === 'paid' ? 'paid' : 'pending'}>{o.payment.status}</Badge></span> },
          { key: 'status', label: 'Status', sort: (o) => o.status, render: (o) => (
            <select aria-label={`Status for ${o.id}`} value={o.status} onChange={(e) => update.mutate({ id: o.id, status: e.target.value })} className="input h-9 w-36 py-1 text-xs capitalize">
              {STATUSES.map((s) => <option key={s} value={s} className="bg-night">{s}</option>)}
            </select>
          ) },
          { key: 'v', label: '', render: (o) => <button onClick={() => setView(o)} className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/10" aria-label={`View ${o.id}`}><Eye size={15} /></button> },
        ]} />
      </Panel>
      <Modal open={!!view} onClose={() => setView(null)} className="max-w-2xl" label="Order details">
        {view && (
          <div className="space-y-6 p-8">
            <div><p className="eyebrow">Order</p><h2 className="font-display text-3xl">{view.id}</h2><p className="text-sm text-mist">{dt(view.createdAt)}</p></div>
            <div className="grid gap-4 text-sm sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 p-4"><p className="label">Customer</p><p>{view.customer.name}</p><p className="text-mist">{view.customer.email}<br />{view.customer.phone}</p></div>
              <div className="rounded-2xl border border-white/10 p-4"><p className="label">Ship to</p><p className="text-mist">{view.shippingAddress.line1}{view.shippingAddress.line2 && `, ${view.shippingAddress.line2}`}<br />{view.shippingAddress.city}, {view.shippingAddress.state} {view.shippingAddress.postalCode}</p></div>
            </div>
            <ul className="divide-y divide-white/5 text-sm">
              {view.items.map((i) => <li key={i.bookId} className="flex justify-between py-2"><span>{i.title} × {i.quantity}</span><span>{money(i.price * i.quantity)}</span></li>)}
              <li className="flex justify-between py-2 text-mist"><span>Shipping ({view.shippingMethod})</span><span>{money(view.shipping)}</span></li>
              {view.discount > 0 && <li className="flex justify-between py-2 text-gold-soft"><span>Discount {view.coupon}</span><span>− {money(view.discount)}</span></li>}
              <li className="flex justify-between py-2 font-semibold"><span>Total</span><span>{money(view.total)}</span></li>
            </ul>
            <form onSubmit={(e) => { e.preventDefault(); update.mutate({ id: view.id, trackingNumber: String(new FormData(e.currentTarget).get('t') || '') }); }} className="flex gap-2">
              <input name="t" defaultValue={view.trackingNumber} placeholder="Courier tracking number" className="input" aria-label="Tracking number" />
              <button className="btn btn-ghost shrink-0">Save</button>
            </form>
            {view.notes && <p className="rounded-xl bg-white/5 p-3 text-sm text-mist">Note: {view.notes}</p>}
            <ol className="space-y-1 text-xs text-mist">{view.history.map((h, i) => <li key={i}><Badge>{h.status}</Badge> <span className="ml-2">{dt(h.at)}</span></li>)}</ol>
          </div>
        )}
      </Modal>
    </>
  );
}
