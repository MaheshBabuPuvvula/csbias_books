export type CoverStyle =
  | 'frame' | 'arcs' | 'sun' | 'stripes' | 'diamonds' | 'waves' | 'stars'
  | 'botanical' | 'deco' | 'minimal' | 'orbit' | 'mountains';

export interface Cover {
  style: CoverStyle;
  /** [background, background-2, accent, text] */
  palette: [string, string, string, string];
  image: string | null;
  /** A scanned wrap-around cover: band positions are fractions of the image width. */
  wrap?: { src: string; back: [number, number]; spine: [number, number]; front: [number, number] } | null;
}

export interface SamplePage {
  type: 'title' | 'dedication' | 'contents' | 'chapter' | 'text' | 'end';
  heading: string;
  text: string;
}

export interface Book {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  /** e.g. "Smt. Bala Latha Madam" — shown as "Under the guidance of …" */
  guidance?: string;
  author: string;
  authorId: string;
  categoryId: string;
  price: number;
  discountPrice: number | null;
  currency: string;
  rating: number;
  reviewCount: number;
  isbn: string;
  publisher: string;
  language: string;
  publishedAt: string;
  pages: number;
  format: string;
  formats: string[];
  description: string;
  longDescription?: string;
  stock: number;
  isBestseller: boolean;
  isFeatured: boolean;
  isNew: boolean;
  popularity: number;
  dimensions: { width: number; height: number; thickness: number };
  cover: Cover;
  sample?: SamplePage[];
  createdAt: string;
  category?: Category;
  authorBio?: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  color: string;
  order: number;
  count?: number;
  preview?: Book[];
}

export interface Author { id: string; name: string; slug: string; bio: string; count?: number }

export interface Review {
  id: string; bookId: string; userId: string | null; name: string; rating: number;
  title: string; body: string; status: 'approved' | 'pending' | 'hidden'; verified: boolean; createdAt: string;
  bookTitle?: string;
}

export interface Address {
  id: string; label?: string; fullName: string; phone: string; line1: string; line2?: string;
  city: string; state: string; postalCode: string; country: string; isDefault?: boolean;
}

export interface User {
  id: string; name: string; email: string; phone?: string; role: 'customer' | 'admin';
  addresses: Address[]; status: 'active' | 'blocked'; createdAt: string;
  orders?: number; spent?: number;
}

export interface OrderItem { bookId: string; title: string; author: string; price: number; mrp?: number; quantity: number; cover: Cover }

export type OrderStatus = 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';

export interface Order {
  id: string; userId: string | null; email: string;
  customer: { name: string; email: string; phone: string };
  shippingAddress: Address;
  items: OrderItem[];
  mrp?: number; subtotal: number; savings?: number; discount: number; shipping: number; total: number;
  coupon: string | null; shippingMethod: string; notes?: string; trackingNumber?: string;
  payment: { method: 'razorpay' | 'cod'; status: string; provider: string; razorpayOrderId?: string; razorpayPaymentId?: string };
  status: OrderStatus;
  history: { status: OrderStatus; at: string }[];
  createdAt: string;
}

export interface Discount {
  id: string; code: string; type: 'percent' | 'flat' | 'shipping'; value: number; minOrder: number;
  active: boolean; description: string; usageCount: number; expiresAt: string | null; amount?: number;
}

export interface HomeData {
  featured: Book[]; bestsellers: Book[]; newArrivals: Book[]; shelf: Book[]; hero: Book[]; bookOfTheDay: Book;
}

export interface Paged<T> { items: T[]; total: number; page: number; pages: number }

export interface StoreSettings {
  id: string; bookOfTheDay: string; heroFeatured: string;
  shipping: { freeThreshold: number; standard: number; express: number };
}
