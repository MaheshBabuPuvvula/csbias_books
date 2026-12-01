import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, Ticket } from 'lucide-react';
import { api } from '../../lib/api';
import type { Discount } from '../../lib/types';
import { money } from '../../lib/format';
import { PageHeader, Toggle } from '../ui';
import { Modal, Spinner } from '../../components/ui/primitives';
import { toast } from '../../store/ui';

export default function DiscountsAdmin() {
  const { data } = useQuery({ queryKey: ['admin-discounts'], queryFn: api.admin.discounts });
  const [draft, setDraft] = useState<Partial<Discount> | null>(null);
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin-discounts'] });
  const create = useMutation({ mutationFn: () => api.admin.createDiscount(draft!), onSuccess: () => { toast('Discount created'); setDraft(null); refresh(); }, onError: (e: Error) => toast('Error', e.message, 'error') });
  const update = useMutation({ mutationFn: ({ id, ...b }: Partial<Discount> & { id: string }) => api.admin.updateDiscount(id, b), onSuccess: refresh });
  const del = useMutation({ mutationFn: api.admin.deleteDiscount, onSuccess: () => { toast('Discount deleted', undefined, 'info'); refresh(); } });
  const describe = (d: Discount) => (d.type === 'percent' ? `${d.value}% off` : d.type === 'flat' ? `${money(d.value)} off` : 'Free shipping');
  return (
    <>
      <PageHeader title="Discounts" sub="Coupon codes customers can apply at checkout." action={<button className="btn btn-gold" onClick={() => setDraft({ code: '', type: 'percent', value: 10, minOrder: 0, description: '', active: true })}><Plus size={16} /> New code</button>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {data?.map((d) => (
          <div key={d.id} className="relative overflow-hidden rounded-3xl border border-dashed border-gold/30 bg-gold/[0.04] p-6">
            <div className="flex items-start justify-between">
              <span className="flex items-center gap-2 font-mono text-xl font-bold tracking-widest text-gold-soft"><Ticket size={18} />{d.code}</span>
              <Toggle on={d.active} onChange={(v) => update.mutate({ id: d.id, active: v })} label={`Toggle ${d.code}`} />
            </div>
            <p className="mt-3 font-display text-3xl">{describe(d)}</p>
            <p className="mt-1 text-sm text-mist">{d.description}</p>
            <div className="mt-4 flex items-center justify-between text-xs text-smoke">
              <span>Min. order {money(d.minOrder)} · used {d.usageCount}×</span>
              <button onClick={() => confirm(`Delete ${d.code}?`) && del.mutate(d.id)} className="hover:text-red-300" aria-label={`Delete ${d.code}`}><Trash2 size={14} /></button>
            </div>
          </div>
        ))}
      </div>
      <Modal open={!!draft} onClose={() => setDraft(null)} className="max-w-lg" label="New discount">
        {draft && (
          <form onSubmit={(e) => { e.preventDefault(); create.mutate(); }} className="grid gap-4 p-8 sm:grid-cols-2">
            <h2 className="font-display text-3xl sm:col-span-2">New discount code</h2>
            <div className="sm:col-span-2"><label className="label" htmlFor="d-code">Code</label><input id="d-code" className="input uppercase" value={draft.code} onChange={(e) => setDraft({ ...draft, code: e.target.value.toUpperCase() })} required pattern="[A-Za-z0-9]{3,20}" /></div>
            <div><label className="label" htmlFor="d-type">Type</label><select id="d-type" className="input" value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value as Discount['type'] })}><option value="percent" className="bg-night">Percentage</option><option value="flat" className="bg-night">Flat amount</option><option value="shipping" className="bg-night">Free shipping</option></select></div>
            <div><label className="label" htmlFor="d-val">Value</label><input id="d-val" type="number" className="input" value={draft.value} onChange={(e) => setDraft({ ...draft, value: Number(e.target.value) })} disabled={draft.type === 'shipping'} /></div>
            <div><label className="label" htmlFor="d-min">Minimum order (₹)</label><input id="d-min" type="number" className="input" value={draft.minOrder} onChange={(e) => setDraft({ ...draft, minOrder: Number(e.target.value) })} /></div>
            <div><label className="label" htmlFor="d-exp">Expires</label><input id="d-exp" type="date" className="input" value={draft.expiresAt ?? ''} onChange={(e) => setDraft({ ...draft, expiresAt: e.target.value || null })} /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="d-desc">Description</label><input id="d-desc" className="input" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} /></div>
            <button className="btn btn-gold sm:col-span-2" disabled={create.isPending}>{create.isPending ? <Spinner /> : 'Create code'}</button>
          </form>
        )}
      </Modal>
    </>
  );
}
