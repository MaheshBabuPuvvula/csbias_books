import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Trash2, Upload, ImageOff } from 'lucide-react';
import { api } from '../../lib/api';
import type { Book, Cover, CoverStyle } from '../../lib/types';
import { categoryName, money } from '../../lib/format';
import { Badge, DataTable, PageHeader, Panel, Toggle } from '../ui';
import { Modal, Spinner } from '../../components/ui/primitives';
import { CoverImage, CssBook } from '../../components/book/CssBook';
import { toast } from '../../store/ui';
import { useCategories } from '../../hooks/queries';

const STYLES: CoverStyle[] = ['frame', 'arcs', 'sun', 'stripes', 'diamonds', 'waves', 'stars', 'botanical', 'deco', 'minimal', 'orbit', 'mountains'];
const PALETTES: Cover['palette'][] = [
  ['#1b1f3a', '#2a3163', '#d4af37', '#f4ead5'], ['#5c1a2b', '#8c2b42', '#e6c27a', '#fbf3e4'], ['#0f3d3e', '#176b6d', '#f2c572', '#f6efe1'],
  ['#2b1d14', '#5b3a24', '#d9a441', '#f3e6cf'], ['#3a1f4b', '#6a3a86', '#f0c987', '#fbf1ea'], ['#1d3b2a', '#2f6b4a', '#e9c46a', '#f4efe2'],
  ['#0b132b', '#1c2541', '#5bc0be', '#f0f4f8'], ['#e9dcc3', '#d8c4a0', '#7a2335', '#1b1f3a'],
];

type Draft = Partial<Book> & { cover: Cover };

const blank = (): Draft => ({
  title: '', author: '', categoryId: 'fiction', price: 499, discountPrice: null, stock: 20, pages: 300, isbn: '', publisher: '',
  language: 'English', format: 'Paperback', formats: ['Paperback'], publishedAt: new Date().toISOString().slice(0, 10),
  description: '', longDescription: '', isBestseller: false, isFeatured: false, isNew: true,
  cover: { style: 'frame', palette: PALETTES[0], image: null },
});

export function BookForm({ initial, onClose }: { initial: Draft; onClose: () => void }) {
  const [d, setD] = useState<Draft>(initial);
  const [uploading, setUploading] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const qc = useQueryClient();
  const { data: cats } = useCategories();
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const save = useMutation({
    mutationFn: () => (d.id ? api.admin.updateBook(d.id, d) : api.admin.createBook(d)),
    onSuccess: () => { toast(d.id ? 'Book updated' : 'Book added', d.title); qc.invalidateQueries(); onClose(); },
    onError: (e: Error) => toast('Could not save', e.message, 'error'),
  });
  const upload = async (f: File) => {
    setUploading(true);
    try { const { url } = await api.admin.uploadCover(f); set('cover', { ...d.cover, image: url }); toast('Cover uploaded'); }
    catch (e) { toast('Upload failed', (e as Error).message, 'error'); }
    setUploading(false);
  };
  const preview = { ...blank(), ...d, id: d.id ?? 'preview', title: d.title || 'Untitled', author: d.author || 'Author', dimensions: { width: 1.4, height: 2.1, thickness: 0.26 } } as Book;
  const input = (k: keyof Draft, label: string, type = 'text', cls = '') => (
    <div className={cls}>
      <label className="label" htmlFor={`b-${String(k)}`}>{label}</label>
      <input id={`b-${String(k)}`} type={type} className="input" value={(d[k] as string | number | null) ?? ''} onChange={(e) => set(k, (type === 'number' ? (e.target.value === '' ? null : Number(e.target.value)) : e.target.value) as never)} />
    </div>
  );

  return (
    <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[260px_1fr]">
      <div className="space-y-5">
        <div className="flex h-80 items-center justify-center rounded-3xl bg-[radial-gradient(circle,rgba(212,175,55,.15),transparent_70%)] [perspective:1000px]">
          <CssBook book={preview} width={160} rotateY={-25} />
        </div>
        <div>
          <p className="label">Cover image</p>
          <input ref={file} type="file" accept="image/png,image/jpeg,image/webp,image/avif" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
          <div className="flex gap-2">
            <button type="button" onClick={() => file.current?.click()} className="btn btn-ghost flex-1 text-xs" disabled={uploading}>{uploading ? <Spinner /> : <><Upload size={14} /> Upload</>}</button>
            {d.cover.image && <button type="button" onClick={() => set('cover', { ...d.cover, image: null })} className="btn btn-ghost text-xs" aria-label="Remove uploaded cover"><ImageOff size={14} /></button>}
          </div>
          <p className="mt-2 text-[11px] text-smoke">Or design one below — generated covers are crisp at any size.</p>
        </div>
        <div>
          <p className="label">Cover design</p>
          <div className="grid grid-cols-4 gap-1.5">
            {STYLES.map((s) => <button type="button" key={s} onClick={() => set('cover', { ...d.cover, style: s })} className={`rounded-lg px-1 py-1.5 text-[10px] capitalize ${d.cover.style === s ? 'bg-gold text-ink' : 'bg-white/5 text-mist hover:text-ivory'}`}>{s}</button>)}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {PALETTES.map((p) => (
              <button type="button" key={p.join()} onClick={() => set('cover', { ...d.cover, palette: p })} aria-label="Choose palette" className={`h-8 w-8 overflow-hidden rounded-full border-2 ${d.cover.palette.join() === p.join() ? 'border-gold' : 'border-transparent'}`} style={{ background: `conic-gradient(${p[0]} 0 50%, ${p[2]} 50% 75%, ${p[3]} 75%)` }} />
            ))}
          </div>
        </div>
      </div>
      <div className="grid content-start gap-4 sm:grid-cols-2">
        <h2 className="font-display text-3xl sm:col-span-2">{d.id ? 'Edit book' : 'Add a new book'}</h2>
        {input('title', 'Title', 'text', 'sm:col-span-2')}
        {input('author', 'Author')}
        <div>
          <label className="label" htmlFor="b-cat">Category</label>
          <select id="b-cat" className="input" value={d.categoryId} onChange={(e) => set('categoryId', e.target.value)}>
            {cats?.map((c) => <option key={c.id} value={c.id} className="bg-night">{c.name}</option>)}
          </select>
        </div>
        {input('price', 'Price (₹)', 'number')}
        {input('discountPrice', 'Discount price (₹)', 'number')}
        {input('stock', 'Stock', 'number')}
        {input('pages', 'Pages', 'number')}
        {input('isbn', 'ISBN')}
        {input('publisher', 'Publisher')}
        {input('language', 'Language')}
        <div>
          <label className="label" htmlFor="b-format">Format</label>
          <select id="b-format" className="input" value={d.format} onChange={(e) => set('format', e.target.value)}>
            {['Hardcover', 'Paperback', 'eBook'].map((f) => <option key={f} className="bg-night">{f}</option>)}
          </select>
        </div>
        {input('publishedAt', 'Publication date', 'date')}
        <div className="sm:col-span-2"><label className="label" htmlFor="b-desc">Short description</label><textarea id="b-desc" className="input min-h-20" value={d.description} onChange={(e) => set('description', e.target.value)} /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="b-long">Full description</label><textarea id="b-long" className="input min-h-28" value={d.longDescription} onChange={(e) => set('longDescription', e.target.value)} /></div>
        <div className="flex flex-wrap gap-6 sm:col-span-2">
          {([['isBestseller', 'Bestseller'], ['isFeatured', 'Featured on homepage'], ['isNew', 'New arrival']] as const).map(([k, l]) => (
            <label key={k} className="flex items-center gap-3 text-sm text-mist"><Toggle on={!!d[k]} onChange={(v) => set(k, v)} label={l} />{l}</label>
          ))}
        </div>
        <div className="flex gap-3 sm:col-span-2">
          <button className="btn btn-gold" disabled={save.isPending}>{save.isPending ? <Spinner /> : d.id ? 'Save changes' : 'Add book'}</button>
          <button type="button" onClick={onClose} className="btn btn-ghost">Cancel</button>
        </div>
      </div>
    </form>
  );
}

export default function BooksAdmin() {
  const { data } = useQuery({ queryKey: ['admin-books'], queryFn: api.admin.books });
  const [editing, setEditing] = useState<Draft | null>(null);
  const qc = useQueryClient();
  const del = useMutation({ mutationFn: api.admin.deleteBook, onSuccess: () => { toast('Book deleted', undefined, 'info'); qc.invalidateQueries(); } });

  return (
    <>
      <PageHeader title="Books" sub={`${data?.length ?? 0} titles in the catalogue`} action={<button className="btn btn-gold" onClick={() => setEditing(blank())}><Plus size={16} /> Add book</button>} />
      <Panel>
        <DataTable<Book>
          rows={data ?? []}
          search={(b) => `${b.title} ${b.author} ${b.isbn}`}
          columns={[
            { key: 'title', label: 'Book', sort: (b) => b.title, render: (b) => (
              <span className="flex items-center gap-3"><span className="h-12 w-8 shrink-0 overflow-hidden rounded-[2px]"><CoverImage book={b} /></span><span className="min-w-0"><span className="block max-w-[220px] truncate font-medium">{b.title}</span><span className="text-xs text-smoke">{b.author}</span></span></span>
            ) },
            { key: 'cat', label: 'Category', sort: (b) => b.categoryId, render: (b) => <span className="text-mist">{categoryName(b.categoryId)}</span> },
            { key: 'price', label: 'Price', sort: (b) => b.discountPrice ?? b.price, render: (b) => <span>{money(b.discountPrice ?? b.price)}{b.discountPrice != null && <span className="ml-1 text-xs text-smoke line-through">{money(b.price)}</span>}</span> },
            { key: 'stock', label: 'Stock', sort: (b) => b.stock, render: (b) => <span className={b.stock <= 10 ? 'text-amber-300' : ''}>{b.stock}</span> },
            { key: 'flags', label: 'Tags', render: (b) => <span className="flex flex-wrap justify-end gap-1 md:justify-start">{b.isBestseller && <Badge tone="admin">bestseller</Badge>}{b.isFeatured && <Badge tone="confirmed">featured</Badge>}{b.isNew && <Badge tone="approved">new</Badge>}</span> },
            { key: 'actions', label: '', className: 'text-right', render: (b) => (
              <span className="flex justify-end gap-1">
                <button onClick={() => setEditing({ ...b })} className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/10" aria-label={`Edit ${b.title}`}><Pencil size={14} /></button>
                <button onClick={() => confirm(`Delete “${b.title}”? This cannot be undone.`) && del.mutate(b.id)} className="grid h-8 w-8 place-items-center rounded-full text-mist hover:bg-red-500/10 hover:text-red-300" aria-label={`Delete ${b.title}`}><Trash2 size={14} /></button>
              </span>
            ) },
          ]}
        />
      </Panel>
      <Modal open={!!editing} onClose={() => setEditing(null)} className="max-w-5xl" label="Book editor">
        {editing && <BookForm initial={editing} onClose={() => setEditing(null)} />}
      </Modal>
    </>
  );
}
