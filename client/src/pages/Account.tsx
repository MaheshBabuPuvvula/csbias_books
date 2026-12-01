import { useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Heart, LogOut, MapPin, Package, User as UserIcon, Plus, Trash2, Star } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../store/auth';
import { useWishlist } from '../store/wishlist';
import { BookCard } from '../components/book/BookCard';
import { CoverImage } from '../components/book/CssBook';
import { Empty, Modal, Spinner } from '../components/ui/primitives';
import { cx, date, money } from '../lib/format';
import { toast } from '../store/ui';
import { OrderTimeline } from './Order';
import type { Address, Book } from '../lib/types';

export function AccountLayout() {
  const { user, ready, logout } = useAuth();
  const navigate = useNavigate();
  if (!ready) return <div className="grid min-h-screen place-items-center"><Spinner className="h-8 w-8 text-gold" /></div>;
  if (!user) return <Navigate to="/login?next=/account" replace />;
  const tabs = [
    { to: '/account', label: 'Profile', icon: UserIcon, end: true },
    { to: '/account/orders', label: 'Orders', icon: Package },
    { to: '/account/wishlist', label: 'Wishlist', icon: Heart },
    { to: '/account/addresses', label: 'Addresses', icon: MapPin },
  ];
  return (
    <div className="section pb-10 pt-32">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-5">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-gradient-to-br from-gold-soft to-gold-deep font-display text-3xl text-ink">{user.name[0]}</span>
          <div><p className="eyebrow">My library</p><h1 className="font-display text-4xl text-ivory sm:text-5xl">Hello, {user.name.split(' ')[0]}</h1></div>
        </div>
        <button onClick={() => { logout(); toast('Signed out', 'See you soon.', 'info'); navigate('/'); }} className="btn btn-ghost"><LogOut size={16} /> Sign out</button>
      </div>
      <div className="grid gap-8 lg:grid-cols-[220px_1fr]">
        <nav className="no-scrollbar flex gap-2 overflow-x-auto lg:flex-col" aria-label="Account">
          {tabs.map((t) => (
            <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => cx('flex shrink-0 items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition', isActive ? 'bg-gold/15 text-ivory' : 'text-mist hover:bg-white/5 hover:text-ivory')}>
              <t.icon size={17} /> {t.label}
            </NavLink>
          ))}
        </nav>
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}><Outlet /></motion.div>
      </div>
    </div>
  );
}

export function Profile() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ name: user!.name, email: user!.email, phone: user!.phone ?? '' });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const save = useMutation({ mutationFn: () => api.updateMe(form), onSuccess: (u) => { setUser(u); toast('Profile updated'); }, onError: (e: Error) => toast('Could not save', e.message, 'error') });
  const change = useMutation({ mutationFn: () => api.changePassword(pw.currentPassword, pw.newPassword), onSuccess: () => { setPw({ currentPassword: '', newPassword: '' }); toast('Password changed'); }, onError: (e: Error) => toast('Could not change password', e.message, 'error') });
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="space-y-4 rounded-[28px] border border-white/10 bg-white/[0.02] p-6 sm:p-8">
        <h2 className="font-display text-2xl">Personal details</h2>
        <div><label className="label" htmlFor="p-name">Name</label><input id="p-name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
        <div><label className="label" htmlFor="p-email">Email</label><input id="p-email" type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
        <div><label className="label" htmlFor="p-phone">Phone</label><input id="p-phone" className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
        <button className="btn btn-gold" disabled={save.isPending}>{save.isPending ? <Spinner /> : 'Save changes'}</button>
        <p className="text-xs text-smoke">Member since {date(user!.createdAt)}</p>
      </form>
      <form onSubmit={(e) => { e.preventDefault(); change.mutate(); }} className="space-y-4 rounded-[28px] border border-white/10 bg-white/[0.02] p-6 sm:p-8">
        <h2 className="font-display text-2xl">Change password</h2>
        <div><label className="label" htmlFor="p-cur">Current password</label><input id="p-cur" type="password" className="input" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} autoComplete="current-password" /></div>
        <div><label className="label" htmlFor="p-new">New password</label><input id="p-new" type="password" className="input" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} autoComplete="new-password" minLength={6} /></div>
        <button className="btn btn-ghost" disabled={change.isPending || !pw.currentPassword || pw.newPassword.length < 6}>{change.isPending ? <Spinner /> : 'Update password'}</button>
      </form>
    </div>
  );
}

export function Orders() {
  const { data, isLoading } = useQuery({ queryKey: ['my-orders'], queryFn: api.myOrders });
  const qc = useQueryClient();
  const cancel = useMutation({ mutationFn: api.cancelOrder, onSuccess: () => { toast('Order cancelled'); qc.invalidateQueries({ queryKey: ['my-orders'] }); }, onError: (e: Error) => toast('Could not cancel', e.message, 'error') });
  if (isLoading) return <Spinner className="h-6 w-6 text-gold" />;
  if (!data?.length) return <Empty icon={<Package size={30} />} title="No orders yet" body="When you buy books, they'll appear here with live tracking." action={<Link to="/shop" className="btn btn-gold">Start shopping</Link>} />;
  return (
    <ul className="space-y-4">
      {data.map((o) => (
        <li key={o.id} className="rounded-[28px] border border-white/10 bg-white/[0.02] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><Link to={`/order/${o.id}`} className="font-semibold text-ivory hover:text-gold">{o.id}</Link><p className="text-xs text-mist">{date(o.createdAt)} · {o.items.length} item(s) · {money(o.total)}</p></div>
            <div className="flex items-center gap-2">
              {['pending', 'confirmed', 'processing'].includes(o.status) && <button onClick={() => cancel.mutate(o.id)} className="rounded-full px-3 py-1.5 text-xs text-mist hover:text-red-300">Cancel</button>}
              <Link to={`/order/${o.id}`} className="btn btn-ghost py-2 text-xs">Details</Link>
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            {o.items.slice(0, 5).map((i) => <span key={i.bookId} className="h-14 w-10 overflow-hidden rounded-[2px]"><CoverImage book={{ id: i.bookId, title: i.title, author: i.author, cover: i.cover, categoryId: '' } as unknown as Book} /></span>)}
          </div>
          <div className="mt-6"><OrderTimeline order={o} /></div>
        </li>
      ))}
    </ul>
  );
}

export function Wishlist() {
  const ids = useWishlist((s) => s.ids);
  const { data, isLoading } = useQuery({ queryKey: ['wish-books', ids], queryFn: () => api.books({ ids: ids.join(','), limit: 100 }), enabled: ids.length > 0 });
  if (!ids.length) return <Empty icon={<Heart size={30} />} title="Your wishlist is empty" body="Tap the heart on any book to save it for later." action={<Link to="/shop" className="btn btn-gold">Discover books</Link>} />;
  if (isLoading) return <Spinner className="h-6 w-6 text-gold" />;
  return <div className="grid grid-cols-1 gap-5 min-[480px]:grid-cols-2 xl:grid-cols-3">{data?.items.map((b, i) => <BookCard key={b.id} book={b} index={i} />)}</div>;
}

export function WishlistPage() {
  return (
    <div className="section pb-10 pt-32">
      <p className="eyebrow mb-3">Saved for later</p>
      <h1 className="mb-10 font-display text-5xl">Wishlist</h1>
      <Wishlist />
    </div>
  );
}

const emptyAddr: Omit<Address, 'id'> = { label: 'Home', fullName: '', phone: '', line1: '', line2: '', city: '', state: '', postalCode: '', country: 'India', isDefault: false };

export function Addresses() {
  const { user, setUser } = useAuth();
  const [editing, setEditing] = useState<(Omit<Address, 'id'> & { id?: string }) | null>(null);
  const list = user?.addresses ?? [];
  const apply = (addresses: Address[]) => user && setUser({ ...user, addresses });
  const save = useMutation({
    mutationFn: () => (editing!.id ? api.updateAddress(editing!.id, editing!) : api.addAddress(editing!)),
    onSuccess: (a) => { apply(a); setEditing(null); toast('Address saved'); },
    onError: (e: Error) => toast('Could not save address', e.message, 'error'),
  });
  const del = useMutation({ mutationFn: api.deleteAddress, onSuccess: (a) => { apply(a); toast('Address removed', undefined, 'info'); } });
  const makeDefault = useMutation({ mutationFn: (id: string) => api.updateAddress(id, { isDefault: true }), onSuccess: apply });
  const f = (k: keyof Address, label: string, cls = '') => (
    <div className={cls}><label className="label" htmlFor={`a-${k}`}>{label}</label><input id={`a-${k}`} className="input" value={String(editing?.[k as keyof typeof editing] ?? '')} onChange={(e) => setEditing({ ...editing!, [k]: e.target.value })} required={!['line2', 'label'].includes(k)} /></div>
  );
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        {list.map((a) => (
          <div key={a.id} className={cx('rounded-[28px] border p-6', a.isDefault ? 'border-gold/40 bg-gold/5' : 'border-white/10 bg-white/[0.02]')}>
            <div className="flex items-center justify-between"><p className="font-semibold">{a.label || 'Address'}</p>{a.isDefault && <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-gold"><Star size={11} fill="currentColor" /> Default</span>}</div>
            <p className="mt-3 text-sm text-mist">{a.fullName}<br />{a.line1}{a.line2 && `, ${a.line2}`}<br />{a.city}, {a.state} {a.postalCode}<br />{a.country} · {a.phone}</p>
            <div className="mt-4 flex gap-3 text-xs">
              <button onClick={() => setEditing(a)} className="text-gold hover:underline">Edit</button>
              {!a.isDefault && <button onClick={() => makeDefault.mutate(a.id)} className="text-mist hover:text-ivory">Make default</button>}
              <button onClick={() => del.mutate(a.id)} className="ml-auto text-mist hover:text-red-300" aria-label="Delete address"><Trash2 size={14} /></button>
            </div>
          </div>
        ))}
        <button onClick={() => setEditing({ ...emptyAddr, fullName: user?.name ?? '', phone: user?.phone ?? '' })} className="grid min-h-44 place-items-center rounded-[28px] border border-dashed border-white/20 text-mist transition hover:border-gold/50 hover:text-ivory">
          <span className="flex items-center gap-2"><Plus size={18} /> Add address</span>
        </button>
      </div>
      <Modal open={!!editing} onClose={() => setEditing(null)} className="max-w-xl" label="Edit address">
        <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="grid gap-4 p-8 sm:grid-cols-2">
          <h2 className="font-display text-3xl sm:col-span-2">{editing?.id ? 'Edit address' : 'New address'}</h2>
          {f('label', 'Label (Home, Work…)')}{f('fullName', 'Full name')}{f('line1', 'Address line 1', 'sm:col-span-2')}{f('line2', 'Address line 2', 'sm:col-span-2')}
          {f('city', 'City')}{f('state', 'State')}{f('postalCode', 'Postal code')}{f('country', 'Country')}{f('phone', 'Phone', 'sm:col-span-2')}
          <button className="btn btn-gold sm:col-span-2" disabled={save.isPending}>{save.isPending ? <Spinner /> : 'Save address'}</button>
        </form>
      </Modal>
    </>
  );
}
