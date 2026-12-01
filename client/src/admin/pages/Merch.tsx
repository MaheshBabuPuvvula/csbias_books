import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import type { Book } from '../../lib/types';
import { PageHeader, Panel, Toggle } from '../ui';
import { CoverImage } from '../../components/book/CssBook';
import { toast } from '../../store/ui';

export default function MerchAdmin() {
  const { data: books } = useQuery({ queryKey: ['admin-books'], queryFn: api.admin.books });
  const { data: settings } = useQuery({ queryKey: ['admin-settings'], queryFn: api.admin.settings });
  const qc = useQueryClient();
  const flag = useMutation({ mutationFn: ({ id, ...b }: Partial<Book> & { id: string }) => api.admin.updateBook(id, b), onSuccess: () => qc.invalidateQueries() });
  const saveSettings = useMutation({ mutationFn: api.admin.updateSettings, onSuccess: () => { toast('Homepage updated'); qc.invalidateQueries(); } });
  const sorted = [...(books ?? [])].sort((a, b) => a.title.localeCompare(b.title));
  return (
    <>
      <PageHeader title="Merchandising" sub="Control what appears on the homepage." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Hero featured book">
          <select className="input" value={settings?.heroFeatured ?? ''} onChange={(e) => saveSettings.mutate({ heroFeatured: e.target.value })} aria-label="Hero book">
            {sorted.map((b) => <option key={b.id} value={b.id} className="bg-night">{b.title}</option>)}
          </select>
          <p className="mt-2 text-xs text-smoke">The book that opens in the cinematic hero.</p>
        </Panel>
        <Panel title="Book of the day">
          <select className="input" value={settings?.bookOfTheDay ?? ''} onChange={(e) => saveSettings.mutate({ bookOfTheDay: e.target.value })} aria-label="Book of the day">
            {sorted.map((b) => <option key={b.id} value={b.id} className="bg-night">{b.title}</option>)}
          </select>
          <p className="mt-2 text-xs text-smoke">Shown in the spotlight section.</p>
        </Panel>
        {settings && (
          <Panel title="Shipping rates" className="lg:col-span-2">
            <form className="grid gap-4 sm:grid-cols-4" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); saveSettings.mutate({ shipping: { freeThreshold: Number(f.get('ft')), standard: Number(f.get('st')), express: Number(f.get('ex')) } }); }}>
              <div><label className="label" htmlFor="m-ft">Free above (₹)</label><input id="m-ft" name="ft" type="number" className="input" defaultValue={settings.shipping.freeThreshold} /></div>
              <div><label className="label" htmlFor="m-st">Standard (₹)</label><input id="m-st" name="st" type="number" className="input" defaultValue={settings.shipping.standard} /></div>
              <div><label className="label" htmlFor="m-ex">Express (₹)</label><input id="m-ex" name="ex" type="number" className="input" defaultValue={settings.shipping.express} /></div>
              <button className="btn btn-gold self-end">Save rates</button>
            </form>
          </Panel>
        )}
      </div>
      <Panel title="Featured, bestseller & new collections" className="mt-6">
        <ul className="divide-y divide-white/[0.05]">
          {sorted.map((b) => (
            <li key={b.id} className="flex flex-wrap items-center gap-4 py-3">
              <span className="h-12 w-8 shrink-0 overflow-hidden rounded-[2px]"><CoverImage book={b} /></span>
              <span className="min-w-0 flex-1"><span className="block truncate text-sm">{b.title}</span><span className="text-xs text-smoke">{b.author}</span></span>
              {([['isFeatured', 'Featured'], ['isBestseller', 'Bestseller'], ['isNew', 'New']] as const).map(([k, l]) => (
                <label key={k} className="flex items-center gap-2 text-xs text-mist"><Toggle on={b[k]} onChange={(v) => flag.mutate({ id: b.id, [k]: v })} label={`${l}: ${b.title}`} />{l}</label>
              ))}
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );
}
