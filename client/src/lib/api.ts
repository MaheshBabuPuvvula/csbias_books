import type {
  Author, Book, Category, Discount, HomeData, Order, Paged, Review, StoreSettings, User, Address,
} from './types';

const TOKEN_KEY = 'csbias.token';

export const tokenStore = {
  get: () => { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } },
  set: (t: string | null) => { try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ } },
};

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

async function request<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const headers = new Headers(init.headers);
  const token = tokenStore.get();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  let body = init.body;
  if (init.json !== undefined) { headers.set('Content-Type', 'application/json'); body = JSON.stringify(init.json); }
  let res: Response;
  try {
    res = await fetch(`/api${path}`, { ...init, headers, body });
  } catch {
    throw new ApiError(0, 'Cannot reach the bookstore server. Is the API running?');
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data?.error || `Request failed (${res.status})`);
  return data as T;
}

const qs = (params: Record<string, unknown>) => {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '' && v !== null && v !== false) s.set(k, String(v));
  const str = s.toString();
  return str ? `?${str}` : '';
};

export interface BookQuery {
  q?: string; category?: string; author?: string; minPrice?: number; maxPrice?: number; minRating?: number;
  bestseller?: boolean; isNew?: boolean; discount?: boolean; featured?: boolean; sort?: string; page?: number; limit?: number; ids?: string;
}

export const api = {
  home: () => request<HomeData>('/home'),
  books: (q: BookQuery = {}) => request<Paged<Book>>(`/books${qs(q as Record<string, unknown>)}`),
  book: (slug: string) => request<Book>(`/books/${slug}`),
  related: (slug: string) => request<Book[]>(`/books/${slug}/related`),
  reviews: (slug: string) => request<Review[]>(`/books/${slug}/reviews`),
  addReview: (slug: string, r: { rating: number; title: string; body: string }) => request<Review>(`/books/${slug}/reviews`, { method: 'POST', json: r }),
  categories: () => request<Category[]>('/categories'),
  authors: () => request<Author[]>('/authors'),
  publicSettings: () => request<{ shipping: StoreSettings['shipping'] }>('/settings/public'),
  validateCoupon: (code: string, subtotal: number) => request<Discount>('/discounts/validate', { method: 'POST', json: { code, subtotal } }),
  subscribe: (email: string) => request<{ ok: true; already: boolean }>('/newsletter', { method: 'POST', json: { email } }),

  register: (b: { name: string; email: string; password: string }) => request<{ token: string; user: User }>('/auth/register', { method: 'POST', json: b }),
  login: (b: { email: string; password: string }) => request<{ token: string; user: User }>('/auth/login', { method: 'POST', json: b }),
  forgot: (email: string) => request<{ ok: true; message: string; devResetLink?: string }>('/auth/forgot', { method: 'POST', json: { email } }),
  reset: (token: string, password: string) => request<{ token: string; user: User }>('/auth/reset', { method: 'POST', json: { token, password } }),
  me: () => request<User>('/me'),
  updateMe: (b: Partial<User>) => request<User>('/me', { method: 'PUT', json: b }),
  changePassword: (currentPassword: string, newPassword: string) => request<{ ok: true }>('/me/password', { method: 'PUT', json: { currentPassword, newPassword } }),
  addAddress: (a: Partial<Address>) => request<Address[]>('/me/addresses', { method: 'POST', json: a }),
  updateAddress: (id: string, a: Partial<Address>) => request<Address[]>(`/me/addresses/${id}`, { method: 'PUT', json: a }),
  deleteAddress: (id: string) => request<Address[]>(`/me/addresses/${id}`, { method: 'DELETE' }),
  wishlist: () => request<{ bookIds: string[]; books: Book[] }>('/me/wishlist'),
  saveWishlist: (bookIds: string[]) => request<{ bookIds: string[] }>('/me/wishlist', { method: 'PUT', json: { bookIds } }),
  cart: () => request<{ items: { bookId: string; quantity: number }[] }>('/me/cart'),
  saveCart: (items: { bookId: string; quantity: number }[]) => request('/me/cart', { method: 'PUT', json: { items } }),

  createOrder: (b: unknown) => request<Order>('/orders', { method: 'POST', json: b }),
  myOrders: () => request<Order[]>('/me/orders'),
  order: (id: string, email?: string) => request<Order>(`/orders/${id}${qs({ email })}`),
  cancelOrder: (id: string) => request<Order>(`/orders/${id}/cancel`, { method: 'POST' }),
  paymentConfig: () => request<{ enabled: boolean; keyId: string | null; mode: 'live' | 'test' }>('/payments/config'),
  razorpayOrder: (orderId: string) => request<{ mode: 'live' | 'test'; razorpayOrderId: string; amount: number; currency: string; keyId: string | null }>('/payments/razorpay/order', { method: 'POST', json: { orderId } }),
  verifyPayment: (b: { orderId: string; razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) =>
    request<Order>('/payments/razorpay/verify', { method: 'POST', json: b }),

  admin: {
    stats: () => request<AdminStats>('/admin/stats'),
    books: () => request<Book[]>('/admin/books'),
    createBook: (b: Partial<Book>) => request<Book>('/admin/books', { method: 'POST', json: b }),
    updateBook: (id: string, b: Partial<Book>) => request<Book>(`/admin/books/${id}`, { method: 'PUT', json: b }),
    deleteBook: (id: string) => request(`/admin/books/${id}`, { method: 'DELETE' }),
    uploadCover: (file: File) => { const f = new FormData(); f.append('file', file); return request<{ url: string }>('/admin/uploads/cover', { method: 'POST', body: f }); },
    updateInventory: (updates: { id: string; stock: number }[]) => request('/admin/inventory', { method: 'PATCH', json: { updates } }),
    createCategory: (c: Partial<Category>) => request<Category>('/admin/categories', { method: 'POST', json: c }),
    updateCategory: (id: string, c: Partial<Category>) => request<Category>(`/admin/categories/${id}`, { method: 'PUT', json: c }),
    deleteCategory: (id: string) => request(`/admin/categories/${id}`, { method: 'DELETE' }),
    createAuthor: (a: Partial<Author>) => request<Author>('/admin/authors', { method: 'POST', json: a }),
    updateAuthor: (id: string, a: Partial<Author>) => request<Author>(`/admin/authors/${id}`, { method: 'PUT', json: a }),
    deleteAuthor: (id: string) => request(`/admin/authors/${id}`, { method: 'DELETE' }),
    orders: () => request<Order[]>('/admin/orders'),
    updateOrder: (id: string, b: { status?: string; trackingNumber?: string }) => request<Order>(`/admin/orders/${id}`, { method: 'PUT', json: b }),
    customers: () => request<User[]>('/admin/customers'),
    updateCustomer: (id: string, b: Partial<User>) => request<User>(`/admin/customers/${id}`, { method: 'PUT', json: b }),
    discounts: () => request<Discount[]>('/admin/discounts'),
    createDiscount: (d: Partial<Discount>) => request<Discount>('/admin/discounts', { method: 'POST', json: d }),
    updateDiscount: (id: string, d: Partial<Discount>) => request<Discount>(`/admin/discounts/${id}`, { method: 'PUT', json: d }),
    deleteDiscount: (id: string) => request(`/admin/discounts/${id}`, { method: 'DELETE' }),
    reviews: () => request<Review[]>('/admin/reviews'),
    updateReview: (id: string, status: string) => request<Review>(`/admin/reviews/${id}`, { method: 'PUT', json: { status } }),
    deleteReview: (id: string) => request(`/admin/reviews/${id}`, { method: 'DELETE' }),
    settings: () => request<StoreSettings>('/admin/settings'),
    updateSettings: (s: Partial<StoreSettings>) => request<StoreSettings>('/admin/settings', { method: 'PUT', json: s }),
  },
};

export interface AdminStats {
  totalSales: number; totalOrders: number; totalCustomers: number; totalBooks: number; avgOrderValue: number; pendingReviews: number;
  lowStock: Pick<Book, 'id' | 'title' | 'author' | 'stock' | 'cover'>[];
  sales: { date: string; revenue: number; orders: number }[];
  byStatus: { status: string; count: number }[];
  catSales: { name: string; revenue: number }[];
  topBooks: { id: string; title: string; author?: string; qty: number; cover?: Book['cover'] }[];
  recentOrders: Order[];
}
