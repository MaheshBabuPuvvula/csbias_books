import { useEffect, useState } from 'react';
import { Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { BarChart3, BookCopy, Boxes, FolderTree, Menu, MessageSquare, Percent, ShoppingCart, Sparkles, Users, UserSquare2, X, ArrowLeft, LogOut } from 'lucide-react';
import { useAuth } from '../store/auth';
import { Spinner } from '../components/ui/primitives';
import { Toasts } from '../components/layout/Overlays';
import { cx } from '../lib/format';
import Dashboard from './pages/Dashboard';
import BooksAdmin from './pages/Books';
import { CategoriesAdmin, AuthorsAdmin } from './pages/Taxonomy';
import InventoryAdmin from './pages/Inventory';
import OrdersAdmin from './pages/Orders';
import CustomersAdmin from './pages/Customers';
import DiscountsAdmin from './pages/Discounts';
import ReviewsAdmin from './pages/Reviews';
import MerchAdmin from './pages/Merch';

const NAV = [
  { to: '/admin', label: 'Dashboard', icon: BarChart3, end: true },
  { to: '/admin/books', label: 'Books', icon: BookCopy },
  { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree },
  { to: '/admin/authors', label: 'Authors', icon: UserSquare2 },
  { to: '/admin/discounts', label: 'Discounts', icon: Percent },
  { to: '/admin/reviews', label: 'Reviews', icon: MessageSquare },
  { to: '/admin/merchandising', label: 'Merchandising', icon: Sparkles },
];

export default function AdminApp() {
  const { user, ready, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => { document.documentElement.style.overflow = ''; }, []);

  if (!ready) return <div className="grid min-h-screen place-items-center"><Spinner className="h-8 w-8 text-gold" /></div>;
  if (!user) return <Navigate to="/login?next=/admin" replace />;
  if (user.role !== 'admin') return (
    <div className="grid min-h-screen place-items-center p-6 text-center">
      <div><h1 className="font-display text-4xl">Admins only</h1><p className="mt-2 text-mist">Your account doesn't have access to the dashboard.</p><Link to="/" className="btn btn-gold mt-6">Back to store</Link></div>
    </div>
  );

  const nav = (
    <nav className="flex flex-col gap-1" aria-label="Admin">
      {NAV.map((n) => (
        <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => cx('relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition', isActive ? 'text-ivory' : 'text-mist hover:bg-white/5 hover:text-ivory')}>
          {({ isActive }) => (<>
            {isActive && <motion.span layoutId="admin-nav" className="absolute inset-0 rounded-xl border border-gold/25 bg-gold/10" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
            <n.icon size={17} className="relative" /><span className="relative">{n.label}</span>
          </>)}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-ink" data-lenis-prevent>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-white/[0.06] bg-night/80 p-5 backdrop-blur-xl lg:flex">
        <Link to="/admin" className="mb-8 flex items-center gap-3 px-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-gold-soft to-gold-deep font-display text-lg font-bold text-ink">C</span>
          <span><span className="block font-display text-xl leading-none">CSB IAS</span><span className="text-[10px] uppercase tracking-[0.3em] text-gold">Admin</span></span>
        </Link>
        {nav}
        <div className="mt-auto space-y-1 border-t border-white/[0.06] pt-4">
          <Link to="/" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-mist hover:text-ivory"><ArrowLeft size={16} /> View store</Link>
          <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-mist hover:text-ivory"><LogOut size={16} /> Sign out</button>
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/[0.06] bg-ink/80 px-4 py-3 backdrop-blur-xl lg:hidden">
        <button onClick={() => setOpen(true)} aria-label="Open admin menu" className="grid h-10 w-10 place-items-center rounded-full hover:bg-white/10"><Menu size={20} /></button>
        <span className="font-display text-xl">CSB IAS Admin</span>
        <Link to="/" aria-label="View store" className="grid h-10 w-10 place-items-center rounded-full hover:bg-white/10"><ArrowLeft size={18} /></Link>
      </header>
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-50 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-ink/70" onClick={() => setOpen(false)} />
            <motion.aside className="absolute inset-y-0 left-0 w-72 bg-night p-5" initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ type: 'spring', stiffness: 300, damping: 32 }}>
              <button onClick={() => setOpen(false)} className="mb-6 ml-auto grid h-9 w-9 place-items-center rounded-full bg-white/5" aria-label="Close menu"><X size={18} /></button>
              {nav}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="px-4 pb-16 pt-6 sm:px-8 lg:ml-64 lg:pt-10">
        <motion.div key={location.pathname} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="mx-auto max-w-7xl">
          <Routes>
            <Route index element={<Dashboard />} />
            <Route path="books" element={<BooksAdmin />} />
            <Route path="inventory" element={<InventoryAdmin />} />
            <Route path="orders" element={<OrdersAdmin />} />
            <Route path="customers" element={<CustomersAdmin />} />
            <Route path="categories" element={<CategoriesAdmin />} />
            <Route path="authors" element={<AuthorsAdmin />} />
            <Route path="discounts" element={<DiscountsAdmin />} />
            <Route path="reviews" element={<ReviewsAdmin />} />
            <Route path="merchandising" element={<MerchAdmin />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Routes>
        </motion.div>
      </main>
      <Toasts />
    </div>
  );
}
