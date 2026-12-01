import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Mail, MapPin, Phone, Send, Compass } from 'lucide-react';
import { FadeIn, RevealText, Empty } from '../components/ui/primitives';
import { BRAND } from '../lib/format';
import { toast } from '../store/ui';

const POLICIES: Record<string, { title: string; updated: string; sections: [string, string][] }> = {
  '/privacy': {
    title: 'Privacy Policy', updated: 'November 2026',
    sections: [
      ['Information we collect', 'We collect the details you give us when you create an account, place an order or subscribe — such as your name, email, phone number and delivery address — along with basic, anonymised usage data that helps us improve the store.'],
      ['How we use it', 'Your information is used to process and deliver orders, provide customer support, personalise recommendations and, if you opt in, send our newsletter. We never sell your personal data.'],
      ['Payments', 'Online payments are processed securely by Razorpay. We do not store your card, UPI or banking details on our servers.'],
      ['Your choices', 'You can update your profile, manage saved addresses, unsubscribe from emails or request deletion of your account at any time by contacting us.'],
      ['Cookies', 'We use essential cookies and local storage to keep you signed in and remember your cart. Optional analytics are only used with your consent.'],
    ],
  },
  '/terms': {
    title: 'Terms & Conditions', updated: 'November 2026',
    sections: [
      ['Using our store', 'By using this website you agree to these terms. You must provide accurate information when creating an account or placing an order, and keep your password secure.'],
      ['Pricing & availability', 'All prices are in Indian Rupees and include applicable taxes. Prices and stock levels may change without notice. If an item becomes unavailable after you order, we will refund you in full.'],
      ['Orders', 'An order is confirmed once payment is successful (or, for cash on delivery, once we send a confirmation). We reserve the right to cancel orders that appear fraudulent.'],
      ['Intellectual property', 'All site content, design and imagery belong to CSB IAS Academy or its licensors and may not be reused without permission.'],
      ['Liability', 'We are not liable for indirect losses arising from use of the site. Nothing in these terms limits your statutory rights as a consumer.'],
    ],
  },
  '/refunds': {
    title: 'Refund Policy', updated: 'November 2026',
    sections: [
      ['7-day returns', 'If you are not happy with your purchase, you can return unused books in their original condition within 7 days of delivery.'],
      ['Damaged or incorrect items', 'If a book arrives damaged or you receive the wrong title, contact us within 48 hours with a photo and we will send a replacement or issue a full refund, including shipping.'],
      ['How refunds work', 'Approved refunds are issued to the original payment method within 5–7 business days. Cash-on-delivery orders are refunded by bank transfer or store credit.'],
      ['Cancellations', 'Orders can be cancelled from your account at no cost until they have been shipped.'],
    ],
  },
  '/shipping': {
    title: 'Shipping Policy', updated: 'November 2026',
    sections: [
      ['Delivery areas', 'We deliver CSB IAS Academy publications to all serviceable pin codes across India. Books can also be collected from our Hyderabad and Vijayawada branches.'],
      ['Delivery times', 'Standard delivery takes 3–5 business days; express delivery takes 1–2 business days in major cities. Orders are dispatched within 24 hours on business days.'],
      ['Shipping charges', 'Standard delivery is free on orders over ₹999; otherwise a flat ₹79 applies. Express delivery is ₹149 (₹70 when your order qualifies for free standard shipping).'],
      ['Tracking', 'You will receive tracking updates by email, and can follow every order from your account.'],
    ],
  },
};

export function Policy() {
  const { pathname } = useLocation();
  const p = POLICIES[pathname];
  if (!p) return null;
  return (
    <div className="section max-w-3xl pb-10 pt-36">
      <p className="eyebrow mb-4">Last updated {p.updated}</p>
      <RevealText text={p.title} as="h1" className="font-display text-5xl text-ivory sm:text-6xl" />
      <div className="mt-12 space-y-10">
        {p.sections.map(([h, body], i) => (
          <FadeIn key={h} delay={i * 0.05}>
            <h2 className="font-display text-2xl text-ivory"><span className="mr-3 text-gold">{String(i + 1).padStart(2, '0')}</span>{h}</h2>
            <p className="mt-3 leading-relaxed text-mist">{body}</p>
          </FadeIn>
        ))}
      </div>
      <p className="mt-16 text-sm text-mist">Questions? <Link to="/contact" className="text-gold underline">Contact us</Link>.</p>
    </div>
  );
}

export function About() {
  const offerings = [
    ['UPSC General Studies', 'Integrated Prelims-cum-Mains (PCM) coaching with structured classes and answer-writing practice.'],
    ['Degree + IAS Integrated Program', 'Graduation alongside UPSC preparation for students who have completed Intermediate (10+2).'],
    ['Mission Ekalavya', 'A civil-services foundation course for school students from classes 6 to 12.'],
    ['Test Series', 'Prelims and Mains test series, including the PSIR optional, with evaluation and feedback.'],
    ['Optional & Interview Guidance', 'Optional-subject coaching, interview guidance and year-long mentorship programmes.'],
    ['Offline, Live & Recorded', 'Classroom coaching in Hyderabad and Vijayawada, live online classes and recorded sessions.'],
  ];
  return (
    <div className="pb-10 pt-36">
      <div className="section max-w-4xl text-center">
        <p className="eyebrow mb-5">About CSB IAS Academy</p>
        <RevealText text="Shaping future civil servants for over two decades." as="h1" className="font-display text-5xl leading-[1.05] text-ivory sm:text-6xl" />
        <FadeIn delay={0.2}>
          <p className="mx-auto mt-8 max-w-2xl text-lg leading-relaxed text-mist">
            CSB IAS Academy is a civil services coaching institute with branches in Hyderabad and Vijayawada. Through expert mentorship,
            structured guidance, test series and comprehensive study materials, we help aspirants prepare for every stage of the UPSC Civil
            Services Examination. This bookstore brings the academy&apos;s study materials to aspirants wherever they prepare.
          </p>
        </FadeIn>
      </div>
      <div className="section mt-20 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[['20+', 'Years of UPSC coaching'], ['150+', 'Rankers trained'], ['10,000+', 'Students mentored'], ['5 lakh+', 'Lives impacted']].map(([n, l], i) => (
          <FadeIn key={l} delay={i * 0.08}><div className="rounded-[28px] border border-white/10 bg-white/[0.02] p-8 text-center"><p className="font-display text-5xl text-gradient-gold">{n}</p><p className="mt-2 text-sm text-mist">{l}</p></div></FadeIn>
        ))}
      </div>
      <div className="section mt-24">
        <p className="eyebrow mb-4">What we offer</p>
        <h2 className="font-display text-4xl text-ivory sm:text-5xl">Courses & programmes</h2>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {offerings.map(([t, b], i) => (
            <FadeIn key={t} delay={(i % 3) * 0.08}>
              <div className="h-full rounded-[28px] border border-white/[0.07] bg-white/[0.025] p-7">
                <h3 className="font-display text-2xl text-ivory">{t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-mist">{b}</p>
              </div>
            </FadeIn>
          ))}
        </div>
        <p className="mt-10 text-sm text-mist">For admissions and batch details, visit <a href={BRAND.website} target="_blank" rel="noreferrer" className="text-gold underline">csbias.com</a> or call either branch.</p>
      </div>
    </div>
  );
}

export function Contact() {
  const [sent, setSent] = useState(false);
  return (
    <div className="section grid gap-12 pb-10 pt-36 lg:grid-cols-2">
      <div>
        <p className="eyebrow mb-4">Contact</p>
        <RevealText text="We're here to help." as="h1" className="font-display text-5xl text-ivory sm:text-6xl" />
        <p className="mt-6 max-w-md text-mist">Questions about an order, which books to start with, or bulk orders for your institution — reach either branch, or send us a message.</p>
        <div className="mt-10 space-y-6">
          {BRAND.branches.map((b) => (
            <div key={b.city} className="rounded-[24px] border border-white/10 bg-white/[0.02] p-6">
              <p className="font-display text-2xl text-ivory">{b.city}</p>
              <p className="mt-3 flex gap-3 text-sm text-mist"><MapPin size={16} className="mt-0.5 shrink-0 text-gold" />{b.address}</p>
              <p className="mt-2 flex gap-3 text-sm text-mist"><Phone size={16} className="mt-0.5 shrink-0 text-gold" />
                <span>{b.phones.map((p, i) => <a key={p} href={`tel:${p.replace(/\s/g, '')}`} className="hover:text-ivory">{p}{i < b.phones.length - 1 ? ', ' : ''}</a>)}</span>
              </p>
            </div>
          ))}
          <p className="flex gap-3 text-mist"><Mail className="text-gold" /><a href={`mailto:${BRAND.email}`} className="hover:text-ivory">{BRAND.email}</a></p>
        </div>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); setSent(true); toast('Message sent', 'Our team will get back to you shortly.'); }} className="space-y-4 self-start rounded-[32px] border border-white/10 bg-white/[0.02] p-8">
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="c-name">Name</label><input id="c-name" className="input" required /></div>
          <div><label className="label" htmlFor="c-phone">Phone</label><input id="c-phone" type="tel" className="input" required /></div>
        </div>
        <div><label className="label" htmlFor="c-email">Email</label><input id="c-email" type="email" className="input" required /></div>
        <div>
          <label className="label" htmlFor="c-subject">Topic</label>
          <select id="c-subject" className="input">
            {['Book order', 'Study material guidance', 'Bulk / institutional order', 'Courses & admissions', 'Other'].map((t) => <option key={t} className="bg-night">{t}</option>)}
          </select>
        </div>
        <div><label className="label" htmlFor="c-msg">Message</label><textarea id="c-msg" className="input min-h-36" required /></div>
        <button className="btn btn-gold" disabled={sent}><Send size={16} /> {sent ? 'Sent — thank you!' : 'Send message'}</button>
      </form>
    </div>
  );
}

export function NotFound() {
  return (
    <div className="section grid min-h-[80vh] place-items-center pt-24">
      <Empty icon={<Compass size={32} />} title="This page wandered off the shelf" body="The page you're looking for doesn't exist — but every UPSC subject is just a click away." action={<Link to="/" className="btn btn-gold">Back to the bookstore</Link>} />
    </div>
  );
}
