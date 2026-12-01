import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'framer-motion';
import { Heart, Menu, Search, ShoppingBag, User, X, LayoutDashboard } from 'lucide-react';
import { useCart } from '../../store/cart';
import { useWishlist } from '../../store/wishlist';
import { useAuth } from '../../store/auth';
import { useUi } from '../../store/ui';
import { cx, BRAND } from '../../lib/format';
import { lockScroll, unlockScroll } from './smoothScroll';

export function Logo({ className }: { className?: string }) {
  return (
    <Link to="/" className={cx('group flex items-center gap-3', className)} aria-label={`${BRAND.name} home`}>
      <span className="relative grid h-10 w-10 shrink-0 place-items-center [perspective:300px]">
        <motion.svg viewBox="0 0 40 40" className="h-10 w-10" whileHover={{ rotateY: 25 }}>
          <defs>
            <linearGradient id="lg" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#f3dc9a" /><stop offset="1" stopColor="#b8902a" /></linearGradient>
          </defs>
          <path d="M6 10c5-2.5 10-2 14 1.5v20c-4-3.5-9-4-14-1.5z" fill="url(#lg)" />
          <path d="M34 10c-5-2.5-10-2-14 1.5v20c4-3.5 9-4 14-1.5z" fill="#f4ead5" className="origin-[20px_20px] transition-transform duration-700 group-hover:[transform:rotateY(-35deg)]" />
          <path d="M20 11.5v20" stroke="#080b16" strokeWidth="0.8" />
        </motion.svg>
      </span>
      <span className="flex flex-col justify-center whitespace-nowrap">
        <span className="block font-display text-[19px] font-bold leading-[1.15] tracking-[0.02em] text-ivory sm:text-[21px]">{BRAND.short}</span>
        <span className="mt-1 block text-[8.5px] font-semibold uppercase leading-none tracking-[0.26em] text-gold sm:text-[9px]">{BRAND.sub}</span>
      </span>
    </Link>
  );
}

const LINKS = [
  { to: '/', label: 'Home' },
  { to: '/shop', label: 'Shop' },
  { to: '/shop?bestseller=true', label: 'Bestsellers' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

export function Navbar() {
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [menu, setMenu] = useState(false);
  const count = useCart((s) => s.lines.reduce((n, l) => n + l.quantity, 0));
  const setCartOpen = useCart((s) => s.setOpen);
  const wish = useWishlist((s) => s.ids.length);
  const user = useAuth((s) => s.user);
  const setSearch = useUi((s) => s.setSearch);
  const location = useLocation();
  const navigate = useNavigate();

  useMotionValueEvent(scrollY, 'change', (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setScrolled(y > 8);
    setHidden(y > 400 && y > prev && !menu);
  });

  useEffect(() => setMenu(false), [location.pathname, location.search]);
  useEffect(() => { if (menu) { lockScroll(); return () => unlockScroll(); } }, [menu]);

  return (
    <>
      <motion.header
        animate={{ y: hidden ? -110 : 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5"
      >
        <nav className={cx(
          'mx-auto flex h-16 max-w-[1400px] items-center justify-between rounded-full px-4 transition-all duration-500 sm:px-6',
          scrolled || menu || location.pathname !== '/' ? 'glass bg-ink/70 shadow-[0_20px_50px_-20px_rgba(0,0,0,.7)]' : 'bg-transparent',
        )} aria-label="Main">
          <Logo />
          <ul className="hidden items-center gap-1 lg:flex">
            {LINKS.map((l) => {
              const active = l.to === location.pathname + (l.to.includes('?') ? location.search : '') || (l.to === '/shop' && location.pathname === '/shop' && !location.search);
              return (
                <li key={l.label}>
                  <NavLink to={l.to} className={cx('relative rounded-full px-4 py-2 text-sm font-medium transition', active ? 'text-ivory' : 'text-mist hover:text-ivory')}>
                    {active && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-white/[0.08]" transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
                    <span className="relative">{l.label}</span>
                  </NavLink>
                </li>
              );
            })}
          </ul>
          <div className="flex items-center gap-1 sm:gap-2">
            <IconBtn label="Search books" onClick={() => setSearch(true)}><Search size={18} /></IconBtn>
            <IconBtn label="Wishlist" onClick={() => navigate('/wishlist')} badge={wish} className="hidden sm:grid"><Heart size={18} /></IconBtn>
            {user?.role === 'admin' && <IconBtn label="Admin dashboard" onClick={() => navigate('/admin')} className="hidden sm:grid"><LayoutDashboard size={18} /></IconBtn>}
            <IconBtn label={user ? 'My account' : 'Sign in'} onClick={() => navigate(user ? '/account' : '/login')} className="hidden sm:grid">
              {user ? <span className="grid h-7 w-7 place-items-center rounded-full bg-gold text-xs font-bold text-ink">{user.name[0]}</span> : <User size={18} />}
            </IconBtn>
            <IconBtn label="Open cart" onClick={() => setCartOpen(true)} badge={count} pulse><ShoppingBag size={18} /></IconBtn>
            <IconBtn label={menu ? 'Close menu' : 'Open menu'} onClick={() => setMenu((m) => !m)} className="lg:hidden">{menu ? <X size={20} /> : <Menu size={20} />}</IconBtn>
          </div>
        </nav>
      </motion.header>

      <AnimatePresence>
        {menu && (
          <motion.div className="fixed inset-0 z-40 bg-ink/95 backdrop-blur-xl lg:hidden" initial={{ clipPath: 'circle(0% at 92% 5%)' }} animate={{ clipPath: 'circle(150% at 92% 5%)' }} exit={{ clipPath: 'circle(0% at 92% 5%)' }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
            <div className="flex h-full flex-col justify-between px-8 pb-10 pt-28">
              <ul className="space-y-2">
                {[...LINKS, { to: user ? '/account' : '/login', label: user ? 'My Account' : 'Sign In' }, { to: '/wishlist', label: 'Wishlist' }, ...(user?.role === 'admin' ? [{ to: '/admin', label: 'Admin' }] : [])].map((l, i) => (
                  <motion.li key={l.label} initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.05 }}>
                    <Link to={l.to} className="block py-1.5 font-display text-4xl text-ivory sm:text-5xl">{l.label}</Link>
                  </motion.li>
                ))}
              </ul>
              <p className="text-sm text-mist">{BRAND.email}<br />{BRAND.branches.map((b) => `${b.city} ${b.phones[0]}`).join(' · ')}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function IconBtn({ children, label, onClick, badge, className, pulse }: { children: React.ReactNode; label: string; onClick: () => void; badge?: number; className?: string; pulse?: boolean }) {
  return (
    <motion.button whileTap={{ scale: 0.9 }} onClick={onClick} aria-label={label} className={cx('relative grid h-10 w-10 place-items-center rounded-full text-ivory transition hover:bg-white/10', className)}>
      {children}
      <AnimatePresence>
        {!!badge && (
          <motion.span key={badge} initial={{ scale: pulse ? 1.8 : 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={{ type: 'spring', stiffness: 500, damping: 18 }}
            className="absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-gold px-1 text-[10px] font-bold text-ink">
            {badge}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}
