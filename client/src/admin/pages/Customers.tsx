import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import type { User } from '../../lib/types';
import { date, money } from '../../lib/format';
import { Badge, DataTable, PageHeader, Panel } from '../ui';
import { toast } from '../../store/ui';

export default function CustomersAdmin() {
  const { data } = useQuery({ queryKey: ['admin-customers'], queryFn: api.admin.customers });
  const qc = useQueryClient();
  const update = useMutation({
    mutationFn: ({ id, ...b }: Partial<User> & { id: string }) => api.admin.updateCustomer(id, b),
    onSuccess: (u) => { toast('Customer updated', `${u.name} is now ${u.status}`); qc.invalidateQueries({ queryKey: ['admin-customers'] }); },
    onError: (e: Error) => toast('Error', e.message, 'error'),
  });
  return (
    <>
      <PageHeader title="Customers" sub={`${data?.filter((u) => u.role === 'customer').length ?? 0} customers · click a status to block or unblock`} />
      <Panel>
        <DataTable<User> rows={data ?? []} search={(u) => `${u.name} ${u.email} ${u.phone}`} columns={[
          { key: 'n', label: 'Customer', sort: (u) => u.name, render: (u) => <span className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-burgundy to-navy-2 text-xs font-bold">{u.name[0]}</span><span><span className="block">{u.name}</span><span className="text-xs text-smoke">{u.email}</span></span></span> },
          { key: 'role', label: 'Role', render: (u) => <Badge>{u.role}</Badge> },
          { key: 'orders', label: 'Orders', sort: (u) => u.orders ?? 0, render: (u) => u.orders },
          { key: 'spent', label: 'Lifetime value', sort: (u) => u.spent ?? 0, render: (u) => money(u.spent ?? 0) },
          { key: 'since', label: 'Joined', sort: (u) => u.createdAt, render: (u) => <span className="text-mist">{date(u.createdAt)}</span> },
          { key: 'status', label: 'Status', render: (u) => (
            <button onClick={() => update.mutate({ id: u.id, status: u.status === 'active' ? 'blocked' : 'active' })} aria-label={`Toggle status for ${u.name}`}><Badge>{u.status}</Badge></button>
          ) },
        ]} />
      </Panel>
    </>
  );
}
