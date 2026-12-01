import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff, Trash2 } from 'lucide-react';
import { api } from '../../lib/api';
import type { Review } from '../../lib/types';
import { date } from '../../lib/format';
import { Badge, DataTable, PageHeader, Panel } from '../ui';
import { Stars } from '../../components/ui/primitives';
import { toast } from '../../store/ui';

export default function ReviewsAdmin() {
  const { data } = useQuery({ queryKey: ['admin-reviews'], queryFn: api.admin.reviews });
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries();
  const setStatus = useMutation({ mutationFn: ({ id, status }: { id: string; status: string }) => api.admin.updateReview(id, status), onSuccess: (r) => { toast(`Review ${r.status}`); refresh(); } });
  const del = useMutation({ mutationFn: api.admin.deleteReview, onSuccess: () => { toast('Review deleted', undefined, 'info'); refresh(); } });
  return (
    <>
      <PageHeader title="Reviews" sub={`${data?.length ?? 0} reviews · hide anything inappropriate`} />
      <Panel>
        <DataTable<Review> rows={data ?? []} search={(r) => `${r.name} ${r.bookTitle} ${r.body}`} columns={[
          { key: 'b', label: 'Book', sort: (r) => r.bookTitle ?? '', render: (r) => <span className="block max-w-[180px] truncate">{r.bookTitle}</span> },
          { key: 'r', label: 'Rating', sort: (r) => r.rating, render: (r) => <Stars value={r.rating} size={12} /> },
          { key: 'body', label: 'Review', render: (r) => <span className="block max-w-sm"><span className="block font-medium">{r.title}</span><span className="line-clamp-2 text-xs text-mist">{r.body}</span><span className="text-[11px] text-smoke">{r.name} · {date(r.createdAt)}</span></span> },
          { key: 's', label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
          { key: 'x', label: '', className: 'text-right', render: (r) => (
            <span className="flex justify-end gap-1">
              <button onClick={() => setStatus.mutate({ id: r.id, status: r.status === 'approved' ? 'hidden' : 'approved' })} className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/10" aria-label={r.status === 'approved' ? 'Hide review' : 'Approve review'}>{r.status === 'approved' ? <EyeOff size={14} /> : <Eye size={14} />}</button>
              <button onClick={() => confirm('Delete this review?') && del.mutate(r.id)} className="grid h-8 w-8 place-items-center rounded-full hover:bg-red-500/10 hover:text-red-300" aria-label="Delete review"><Trash2 size={14} /></button>
            </span>
          ) },
        ]} />
      </Panel>
    </>
  );
}
