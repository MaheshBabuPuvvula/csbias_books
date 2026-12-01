/** Brand details from csbias.com — edit here to update the whole site. */
export const BRAND = {
  name: 'CSB IAS Academy',
  short: 'CSB IAS',
  sub: 'Academy · Books',
  tagline: 'Everything you need for UPSC success, under one roof',
  about: 'CSB IAS Academy is committed to shaping future civil servants through expert guidance, comprehensive study materials, regular test series and personalised mentorship.',
  email: 'csbiasacademy@gmail.com',
  phone: '+91 99664 36875',
  website: 'https://csbias.com',
  branches: [
    {
      city: 'Hyderabad',
      address: "CSB IAS Academy, Bala Latha's Tushara Building, Ashok Nagar, Hyderabad, Telangana – 500080",
      phones: ['+91 99664 36875', '+91 63090 78111'],
    },
    {
      city: 'Vijayawada',
      address: "CSB IAS Academy, Lagadapati's Block, Andhra Loyola College, Veterinary Colony, Vijayawada, Andhra Pradesh – 520008",
      phones: ['+91 99633 78333', '+91 99895 89222'],
    },
  ],
  social: {
    youtube: 'https://www.youtube.com/@balalathamadam',
    facebook: 'https://www.facebook.com/profile.php?id=100063546678172',
    instagram: 'https://www.instagram.com/balalathamallavarapu/',
    telegram: 'https://t.me/Balalathascsbiasacademy',
    x: 'https://x.com/MissionEkalavya',
  },
  stats: [
    ['20+', 'Years of UPSC coaching'],
    ['150+', 'Rankers trained'],
    ['10,000+', 'Students mentored'],
  ] as [string, string][],
};

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
export const money = (n: number) => inr.format(Math.round(n || 0));

export const date = (iso: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  new Date(iso).toLocaleDateString('en-IN', opts);

export const unitPrice = (b: { price: number; discountPrice: number | null }) => b.discountPrice ?? b.price;
export const discountPct = (b: { price: number; discountPrice: number | null }) =>
  b.discountPrice != null && b.discountPrice < b.price ? Math.round(((b.price - b.discountPrice) / b.price) * 100) : 0;

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

export const CATEGORY_NAMES: Record<string, string> = {
  'indian-polity': 'Indian Polity', governance: 'Governance', 'ancient-medieval-history': 'Indian History',
  'modern-india': 'Modern India', geography: 'World & Indian Geography', 'indian-economy': 'Indian Economy',
  'environment-ecology': 'Environment & Ecology', 'science-technology': 'Science & Technology', 'indian-society': 'Indian Society & Social Issues',
};
export const categoryName = (id: string) => CATEGORY_NAMES[id] ?? id.replace(/-/g, ' ');
