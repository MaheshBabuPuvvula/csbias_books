import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { CartDrawer } from './CartDrawer';
import { SearchOverlay, Toasts, Cursor } from './Overlays';
import { FlipBookHost } from '../book/FlipBook';
import { QuickViewHost } from '../book/QuickView';
import { scrollToTop } from './smoothScroll';

/** Page transition: a gold-edged curtain sweeps across, then the new page fades up. */
function Curtain() {
  return (
    <motion.div aria-hidden className="pointer-events-none fixed inset-0 z-[95] origin-bottom bg-night"
      initial={{ scaleY: 1 }} animate={{ scaleY: 0 }} exit={{ scaleY: 0 }}
      transition={{ duration: 0.75, ease: [0.76, 0, 0.24, 1] }}>
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold to-transparent" />
    </motion.div>
  );
}

export function Layout() {
  const location = useLocation();
  useEffect(() => {
    scrollToTop(true);
    const t = setTimeout(() => ScrollTrigger.refresh(), 900);
    return () => clearTimeout(t);
  }, [location.pathname]);

  return (
    <div className="grain min-h-screen">
      <a href="#main" className="sr-only z-[300] rounded bg-gold px-4 py-2 text-ink focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
      <Navbar />
      <AnimatePresence mode="wait">
        <motion.main id="main" key={location.pathname}
          initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}>
          <Curtain />
          <Outlet />
        </motion.main>
      </AnimatePresence>
      <Footer />
      <CartDrawer />
      <SearchOverlay />
      <QuickViewHost />
      <FlipBookHost />
      <Toasts />
      <Cursor />
    </div>
  );
}
