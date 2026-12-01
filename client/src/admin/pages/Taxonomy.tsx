import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { api } from '../../lib/api';
import type { Author, Category } from '../../lib/types';
import { DataTable, PageHeader, Panel } from '../ui';
import { Modal, Spinner } from '../../components/ui/primitives';
import { toast } from '../../store/ui';

export function CategoriesAdmin() {
  const { data } = useQuery({ queryKey: ['categories'], queryFn: api.categories });
  const [edit, setEdit] = useState<Partial<Category> | null>(null);
  const qc = useQueryClient();
  const done = (msg: string) => { toast(msg); qc.invalidateQueries(); setEdit(null); };
  const save = useMutation({ mutationFn: () => (edit!.id ? api.admin.updateCategory(edit!.id, edit!) : api.admin.createCategory(edit!)), onSuccess: () => done('Category saved'), onError: (e: Error) => toast('Error', e.message, 'error') });
  const del = useMutation({ mutationFn: api.admin.deleteCategory, onSuccess: () => done('Category deleted'), onError: (e: Error) => toast('Cannot delete', e.message, 'error') });
  return (
    <>
      <PageHeader title="Categories" sub="Organise the catalogue into genres." action={<button className="btn btn-gold" onClick={() => setEdit({ name: '', description: '', color: '#7a2335' })}><Plus size={16} /> Add category</button>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {data?.map((c) => (
          <div key={c.id} className="relative overflow-hidden rounded-3xl border border-white/[0.07] p-5" style={{ background: `linear-gradient(150deg, ${c.color}44, transparent 70%)` }}>
            <p className="font-display text-2xl">{c.name}</p>
            <p className="mt-1 pr-16 text-xs text-mist">{c.description}</p>
            <p className="mt-4 text-xs text-smoke">{c.count} books</p>
            <div className="absolute right-3 top-3 flex gap-1">
              <button onClick={() => setEdit(c)} className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/10" aria-label={`Edit ${c.name}`}><Pencil size={14} /></button>
              <button onClick={() => confirm(`Delete ${c.name}?`) && del.mutate(c.id)} className="grid h-8 w-8 place-items-center rounded-full hover:bg-red-500/10 hover:text-red-300" aria-label={`Delete ${c.name}`}><Trash2 size={14} /></button>
            </div>
          </div>
        ))}
      </div>
      <Modal open={!!edit} onClose={() => setEdit(null)} className="max-w-lg" label="Category editor">
        {edit && (
          <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="space-y-4 p-8">
            <h2 className="font-display text-3xl">{edit.id ? 'Edit category' : 'New category'}</h2>
            <div><label className="label" htmlFor="c-n">Name</label><input id="c-n" className="input" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} required /></div>
            <div><label className="label" htmlFor="c-d">Description</label><textarea id="c-d" className="input" value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></div>
            <div><label className="label" htmlFor="c-c">Accent colour</label><input id="c-c" type="color" className="h-11 w-20 cursor-pointer rounded-lg bg-transparent" value={edit.color} onChange={(e) => setEdit({ ...edit, color: e.target.value })} /></div>
            <button className="btn btn-gold" disabled={save.isPending}>{save.isPending ? <Spinner /> : 'Save'}</button>
          </form>
        )}
      </Modal>
    </>
  );
}

export function AuthorsAdmin() {
  const { data } = useQuery({ queryKey: ['authors'], queryFn: api.authors });
  const [edit, setEdit] = useState<Partial<Author> | null>(null);
  const qc = useQueryClient();
  const done = (msg: string) => { toast(msg); qc.invalidateQueries(); setEdit(null); };
  const save = useMutation({ mutationFn: () => (edit!.id ? api.admin.updateAuthor(edit!.id, edit!) : api.admin.createAuthor(edit!)), onSuccess: () => done('Author saved'), onError: (e: Error) => toast('Error', e.message, 'error') });
  const del = useMutation({ mutationFn: api.admin.deleteAuthor, onSuccess: () => done('Author deleted'), onError: (e: Error) => toast('Cannot delete', e.message, 'error') });
  return (
    <>
      <PageHeader title="Authors" sub={`${data?.length ?? 0} authors`} action={<button className="btn btn-gold" onClick={() => setEdit({ name: '', bio: '' })}><Plus size={16} /> Add author</button>} />
      <Panel>
        <DataTable<Author> rows={data ?? []} search={(a) => a.name} columns={[
          { key: 'name', label: 'Name', sort: (a) => a.name, render: (a) => <span className="font-medium">{a.name}</span> },
          { key: 'bio', label: 'Bio', render: (a) => <span className="line-clamp-1 max-w-md text-mist">{a.bio || '—'}</span> },
          { key: 'count', label: 'Books', sort: (a) => a.count ?? 0, render: (a) => a.count },
          { key: 'x', label: '', className: 'text-right', render: (a) => (
            <span className="flex justify-end gap-1">
              <button onClick={() => setEdit(a)} className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/10" aria-label={`Edit ${a.name}`}><Pencil size={14} /></button>
              <button onClick={() => confirm(`Delete ${a.name}?`) && del.mutate(a.id)} className="grid h-8 w-8 place-items-center rounded-full hover:bg-red-500/10 hover:text-red-300" aria-label={`Delete ${a.name}`}><Trash2 size={14} /></button>
            </span>
          ) },
        ]} />
      </Panel>
      <Modal open={!!edit} onClose={() => setEdit(null)} className="max-w-lg" label="Author editor">
        {edit && (
          <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="space-y-4 p-8">
            <h2 className="font-display text-3xl">{edit.id ? 'Edit author' : 'New author'}</h2>
            <div><label className="label" htmlFor="a-n">Name</label><input id="a-n" className="input" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} required /></div>
            <div><label className="label" htmlFor="a-b">Biography</label><textarea id="a-b" className="input min-h-32" value={edit.bio} onChange={(e) => setEdit({ ...edit, bio: e.target.value })} /></div>
            <button className="btn btn-gold" disabled={save.isPending}>{save.isPending ? <Spinner /> : 'Save'}</button>
          </form>
        )}
      </Modal>
    </>
  );
}
