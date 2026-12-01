import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone, Globe } from 'lucide-react';
import { Logo } from './Navbar';
import { BRAND } from '../../lib/format';
import { useCategories } from '../../hooks/queries';

const SOCIAL: { label: string; href: string; path: string }[] = [
  { label: 'YouTube', href: BRAND.social.youtube, path: 'M21.6 7.2a2.6 2.6 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4a2.6 2.6 0 0 0-1.8 1.8C2 8.8 2 12 2 12s0 3.2.4 4.8a2.6 2.6 0 0 0 1.8 1.8c1.6.4 7.8.4 7.8.4s6.2 0 7.8-.4a2.6 2.6 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8ZM10 15V9l5.2 3L10 15Z' },
  { label: 'Facebook', href: BRAND.social.facebook, path: 'M14 8.5V6.6c0-.9.6-1.1 1-1.1h2.6V2H14c-3.9 0-4.7 2.9-4.7 4.7v1.8H7v3.6h2.3V22H14v-9.9h3.2l.4-3.6H14Z' },
  { label: 'Instagram', href: BRAND.social.instagram, path: 'M12 7.3a4.7 4.7 0 1 0 0 9.4 4.7 4.7 0 0 0 0-9.4Zm0 7.7a3 3 0 1 1 0-6 3 3 0 0 1 0 6Zm6-7.9a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 0 1 2.2 0ZM21.9 8c-.1-1.6-.4-3-1.6-4.2C19.1 2.5 17.6 2.2 16 2.1 14.4 2 9.6 2 8 2.1c-1.6.1-3 .4-4.2 1.6C2.5 4.9 2.2 6.4 2.1 8 2 9.6 2 14.4 2.1 16c.1 1.6.4 3 1.6 4.2 1.2 1.2 2.6 1.5 4.2 1.6 1.6.1 6.4.1 8 0 1.6-.1 3-.4 4.2-1.6 1.2-1.2 1.5-2.6 1.6-4.2.1-1.6.1-6.4 0-8Zm-2.1 9.9a3.2 3.2 0 0 1-1.8 1.8c-1.3.5-4.3.4-5.9.4s-4.6.1-5.9-.4a3.2 3.2 0 0 1-1.8-1.8c-.5-1.3-.4-4.3-.4-5.9s-.1-4.6.4-5.9A3.2 3.2 0 0 1 6.1 4.3C7.4 3.8 10.4 4 12 4s4.6-.1 5.9.4a3.2 3.2 0 0 1 1.8 1.8c.5 1.3.4 4.3.4 5.9s.1 4.6-.4 5.9Z' },
  { label: 'Telegram', href: BRAND.social.telegram, path: 'M21.5 3.6 2.9 10.8c-1.3.5-1.3 1.2-.2 1.5l4.8 1.5 1.8 5.6c.2.6.1.9.8.9.5 0 .7-.2 1-.5l2.4-2.3 4.9 3.6c.9.5 1.6.2 1.8-.8l3.2-15.2c.3-1.3-.5-1.9-1.7-1.5ZM8.6 13.4l9.6-6.1c.5-.3.9-.1.5.2l-8.2 7.4-.3 3.4-1.6-4.9Z' },
  { label: 'X', href: BRAND.social.x, path: 'M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.2-8.3L2 3h6.4l4.4 5.8L17.8 3Zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5Z' },
];

export function Footer() {
  const { data: cats } = useCategories();
  return (
    <footer className="relative mt-24 overflow-hidden border-t border-white/[0.06] bg-gradient-to-b from-night to-ink">
      <div className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[60rem] -translate-x-1/2 rounded-full bg-gold/[0.06] blur-3xl" />
      <div className="section relative grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-[1.3fr_0.8fr_1fr_0.8fr_1.5fr] lg:py-20">
        <div>
          <Logo />
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-mist">{BRAND.about}</p>
          <div className="mt-6 flex flex-wrap gap-2">
            {SOCIAL.map((s) => (
              <a key={s.label} href={s.href} target="_blank" rel="noreferrer" aria-label={`CSB IAS Academy on ${s.label}`} className="grid h-10 w-10 place-items-center rounded-full border border-white/10 text-mist transition hover:-translate-y-0.5 hover:border-gold/60 hover:text-gold">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor"><path d={s.path} /></svg>
              </a>
            ))}
          </div>
        </div>
        <FooterCol title="Shop" links={[['All study materials', '/shop'], ['Bestsellers', '/shop?bestseller=true'], ['New releases', '/shop?isNew=true'], ['Offers', '/shop?discount=true'], ['Wishlist', '/wishlist']]} />
        <FooterCol title="Subjects" links={(cats ?? []).slice(0, 7).map((c) => [c.name, `/shop?category=${c.id}`])} />
        <FooterCol title="Academy" links={[['About us', '/about'], ['Contact', '/contact'], ['Privacy policy', '/privacy'], ['Terms & conditions', '/terms'], ['Refund policy', '/refunds'], ['Shipping policy', '/shipping']]} />
        <div>
          <h3 className="eyebrow mb-5">Visit our branches</h3>
          <ul className="space-y-5 text-sm text-mist">
            {BRAND.branches.map((b) => (
              <li key={b.city}>
                <p className="mb-1.5 font-semibold text-ivory">{b.city}</p>
                <p className="flex gap-3"><MapPin size={15} className="mt-0.5 shrink-0 text-gold" />{b.address}</p>
                <p className="mt-1.5 flex gap-3"><Phone size={15} className="mt-0.5 shrink-0 text-gold" />
                  <span>{b.phones.map((p, i) => <a key={p} href={`tel:${p.replace(/\s/g, '')}`} className="hover:text-ivory">{p}{i < b.phones.length - 1 ? ', ' : ''}</a>)}</span>
                </p>
              </li>
            ))}
            <li className="flex gap-3"><Mail size={15} className="shrink-0 text-gold" /><a href={`mailto:${BRAND.email}`} className="hover:text-ivory">{BRAND.email}</a></li>
            <li className="flex gap-3"><Globe size={15} className="shrink-0 text-gold" /><a href={BRAND.website} target="_blank" rel="noreferrer" className="hover:text-ivory">csbias.com</a></li>
          </ul>
        </div>
      </div>
      <div className="section relative flex flex-col items-center justify-between gap-4 border-t border-white/[0.06] py-6 text-xs text-smoke sm:flex-row">
        <p>© {new Date().getFullYear()} {BRAND.name}. All rights reserved.</p>
        <p>Secure payments by Razorpay · UPI · Cards · Netbanking</p>
      </div>
      <div aria-hidden className="pointer-events-none select-none overflow-hidden whitespace-nowrap text-center font-display text-[15vw] leading-[0.85] text-white/[0.025]">CSB IAS Academy</div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: string[][] }) {
  return (
    <div>
      <h3 className="eyebrow mb-5">{title}</h3>
      <ul className="space-y-2.5 text-sm">
        {links.map(([label, to]) => (
          <li key={label}><Link to={to} className="text-mist transition hover:pl-1 hover:text-ivory">{label}</Link></li>
        ))}
      </ul>
    </div>
  );
}
