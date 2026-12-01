import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Save, AlertTriangle } from 'lucide-react';
import { api } from '../../lib/api';
import type { Book } from '../../lib/types';
import { DataTable, PageHeader, Panel } from '../ui';
import { Spinner } from '../../components/ui/primitives';
import { CoverImage } from '../../components/book/CssBook';
import { toast } from '../../store/ui';
import { cx } from '../../lib/format';

export default function InventoryAdmin() {
  const { data } = useQuery({ queryKey: ['admin-books'], queryFn: api.admin.books });
  const [edits, setEdits] = useState<Record<string, number>>({});
  const [onlyLow, setOnlyLow] = useState(false);
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: () => api.admin.updateInventory(Object.entries(edits).map(([id, stock]) => ({ id, stock }))),
    onSuccess: () => { toast('Inventory updated', `${Object.keys(edits).length} titles`); setEdits({}); qc.invalidateQueries(); },
  });
  const rows = (data ?? []).filter((b) => !onlyLow || b.stock <= 10);
  const low = (data ?? []).filter((b) => b.stock <= 10).length;
  const n = Object.keys(edits).length;
  return (
    <>
      <PageHeader title="Inventory" sub={`${low} titles at or below 10 copies`} action={
        <button className="btn btn-gold" disabled={!n || save.isPending} onClick={() => save.mutate()}>{save.isPending ? <Spinner /> : <><Save size={16} /> Save {n || ''} changes</>}</button>
      } />
      <label className="mb-4 flex items-center gap-2 text-sm text-mist"><input type="checkbox" checked={onlyLow} onChange={(e) => setOnlyLow(e.target.checked)} className="accent-[#d4af37]" /> Show low stock only</label>
      <Panel>
        <DataTable<Book> rows={rows} search={(b) => `${b.title} ${b.isbn}`} pageSize={20} columns={[
          { key: 't', label: 'Book', sort: (b) => b.title, render: (b) => <span className="flex items-center gap-3"><span className="h-10 w-7 shrink-0 overflow-hidden rounded-[2px]"><CoverImage book={b} /></span><span className="max-w-[260px] truncate">{b.title}</span></span> },
          { key: 'isbn', label: 'ISBN', render: (b) => <span className="text-xs text-mist">{b.isbn}</span> },
          { key: 'status', label: 'Status', sort: (b) => b.stock, render: (b) => b.stock === 0 ? <span className="text-red-300">Out of stock</span> : b.stock <= 10 ? <span className="flex items-center gap-1 text-amber-300"><AlertTriangle size={12} /> Low</span> : <span className="text-emerald-300">Healthy</span> },
          { key: 'stock', label: 'Stock', sort: (b) => b.stock, render: (b) => (
            <input type="number" min={0} aria-label={`Stock for ${b.title}`} value={edits[b.id] ?? b.stock} onChange={(e) => setEdits({ ...edits, [b.id]: Number(e.target.value) })}
              className={cx('input h-9 w-24 py-1 text-right', edits[b.id] !== undefined && 'border-gold/60')} />
          ) },
        ]} />
      </Panel>
    </>
  );
}
