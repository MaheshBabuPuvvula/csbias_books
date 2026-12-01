import { lazy, Suspense, useEffect, useState } from 'react';
import { createBrowserRouter, RouterProvider, useRouteError, Link } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
import { Preloader } from './components/layout/Overlays';
import { initSmoothScroll } from './components/layout/smoothScroll';
import { fontsReady } from './lib/cover';
import { useAuth } from './store/auth';
import { useCart } from './store/cart';
import { api } from './lib/api';
import { Spinner } from './components/ui/primitives';
import Home from './pages/Home';

const Shop = lazy(() => import('./pages/Shop'));
const BookDetail = lazy(() => import('./pages/BookDetail'));
const Checkout = lazy(() => import('./pages/Checkout'));
const OrderPage = lazy(() => import('./pages/Order'));
const auth = () => import('./pages/Auth');
const Login = lazy(() => auth().then((m) => ({ default: m.Login })));
const Register = lazy(() => auth().then((m) => ({ default: m.Register })));
const ForgotPassword = lazy(() => auth().then((m) => ({ default: m.ForgotPassword })));
const ResetPassword = lazy(() => auth().then((m) => ({ default: m.ResetPassword })));
const account = () => import('./pages/Account');
const AccountLayout = lazy(() => account().then((m) => ({ default: m.AccountLayout })));
const Profile = lazy(() => account().then((m) => ({ default: m.Profile })));
const Orders = lazy(() => account().then((m) => ({ default: m.Orders })));
const Wishlist = lazy(() => account().then((m) => ({ default: m.Wishlist })));
const WishlistPage = lazy(() => account().then((m) => ({ default: m.WishlistPage })));
const Addresses = lazy(() => account().then((m) => ({ default: m.Addresses })));
const info = () => import('./pages/Info');
const Policy = lazy(() => info().then((m) => ({ default: m.Policy })));
const About = lazy(() => info().then((m) => ({ default: m.About })));
const Contact = lazy(() => info().then((m) => ({ default: m.Contact })));
const NotFound = lazy(() => info().then((m) => ({ default: m.NotFound })));
const AdminApp = lazy(() => import('./admin/AdminApp'));

const Page = ({ children }: { children: React.ReactNode }) => (
  <Suspense fallback={<div className="grid min-h-screen place-items-center"><Spinner className="h-8 w-8 text-gold" /></div>}>{children}</Suspense>
);

function RouteError() {
  const err = useRouteError() as Error | undefined;
  return (
    <div className="grid min-h-screen place-items-center p-6 text-center">
      <div>
        <p className="eyebrow">Something went wrong</p>
        <h1 className="mt-3 font-display text-5xl">A page came loose from the binding.</h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-mist">{err?.message ?? 'Unexpected error'}</p>
        <div className="mt-8 flex justify-center gap-3"><button className="btn btn-gold" onClick={() => location.reload()}>Reload</button><Link to="/" className="btn btn-ghost">Home</Link></div>
      </div>
    </div>
  );
}

const router = createBrowserRouter([
  {
    element: <Layout />,
    errorElement: <RouteError />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/shop', element: <Page><Shop /></Page> },
      { path: '/book/:slug', element: <Page><BookDetail /></Page> },
      { path: '/checkout', element: <Page><Checkout /></Page> },
      { path: '/order/:id', element: <Page><OrderPage /></Page> },
      { path: '/login', element: <Page><Login /></Page> },
      { path: '/register', element: <Page><Register /></Page> },
      { path: '/forgot-password', element: <Page><ForgotPassword /></Page> },
      { path: '/reset-password', element: <Page><ResetPassword /></Page> },
      { path: '/wishlist', element: <Page><WishlistPage /></Page> },
      {
        path: '/account', element: <Page><AccountLayout /></Page>,
        children: [
          { index: true, element: <Page><Profile /></Page> },
          { path: 'orders', element: <Page><Orders /></Page> },
          { path: 'wishlist', element: <Page><Wishlist /></Page> },
          { path: 'addresses', element: <Page><Addresses /></Page> },
        ],
      },
      { path: '/about', element: <Page><About /></Page> },
      { path: '/contact', element: <Page><Contact /></Page> },
      ...['/privacy', '/terms', '/refunds', '/shipping'].map((path) => ({ path, element: <Page><Policy /></Page> })),
      { path: '*', element: <Page><NotFound /></Page> },
    ],
  },
  { path: '/admin/*', element: <Page><AdminApp /></Page>, errorElement: <RouteError /> },
]);

/** Keep the signed-in customer's server-side cart in sync with the local one. */
function useCartSync() {
  const user = useAuth((s) => s.user);
  useEffect(() => {
    if (!user) return;
    let t: number;
    const unsub = useCart.subscribe((s, prev) => {
      if (s.lines === prev.lines) return;
      clearTimeout(t);
      t = window.setTimeout(() => api.saveCart(s.lines.map((l) => ({ bookId: l.book.id, quantity: l.quantity }))).catch(() => undefined), 600);
    });
    return () => { unsub(); clearTimeout(t); };
  }, [user]);
}

export default function App() {
  const [ready, setReady] = useState(false);
  const bootstrap = useAuth((s) => s.bootstrap);
  useCartSync();
  useEffect(() => {
    initSmoothScroll();
    bootstrap();
    let seen = false;
    try { seen = sessionStorage.getItem('csbias.intro') === '1'; sessionStorage.setItem('csbias.intro', '1'); } catch { /* ignore */ }
    const min = new Promise((r) => setTimeout(r, seen ? 150 : 1100));
    Promise.all([fontsReady(), min]).then(() => setReady(true));
  }, [bootstrap]);
  return (
    <>
      <Preloader done={ready} />
      <RouterProvider router={router} />
    </>
  );
}
