import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Eye, EyeOff, KeyRound, Mail } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../store/auth';
import { useCart } from '../store/cart';
import { useWishlist } from '../store/wishlist';
import { Spinner } from '../components/ui/primitives';
import { CssBook } from '../components/book/CssBook';
import { useHome } from '../hooks/queries';
import { toast } from '../store/ui';
import type { User } from '../lib/types';

/** After signing in, merge the local cart & wishlist with the account's saved ones. */
export async function syncAfterLogin() {
  try {
    const [cart, wish] = await Promise.all([api.cart(), api.wishlist()]);
    const local = useCart.getState().lines;
    const ids = new Set(local.map((l) => l.book.id));
    const missing = cart.items.filter((i) => !ids.has(i.bookId));
    if (missing.length) {
      const res = await api.books({ ids: missing.map((m) => m.bookId).join(','), limit: 100 });
      useCart.getState().replace([...local, ...res.items.map((b) => ({ book: b, quantity: missing.find((m) => m.bookId === b.id)!.quantity }))]);
    }
    const merged = [...new Set([...useWishlist.getState().ids, ...wish.bookIds])];
    useWishlist.getState().setIds(merged);
    await api.saveWishlist(merged);
  } catch { /* non-fatal */ }
}

function AuthShell({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  const { data } = useHome();
  const books = data?.featured.slice(0, 3) ?? [];
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-[radial-gradient(ellipse_at_center,#1c2550,#080b16_75%)] lg:flex lg:items-center lg:justify-center">
        <div className="absolute inset-0 opacity-50" style={{ background: 'radial-gradient(400px 300px at 50% 40%, rgba(212,175,55,.25), transparent 70%)' }} />
        <div className="relative h-[420px] w-[460px] [perspective:1200px]">
          {books.map((b, i) => (
            <motion.div key={b.id} className="absolute top-10" style={{ left: 40 + i * 110, zIndex: i === 1 ? 3 : 1 }}
              initial={{ y: 60, opacity: 0 }} animate={{ y: [0, -14, 0], opacity: 1 }} transition={{ y: { duration: 5 + i, repeat: Infinity, ease: 'easeInOut' }, opacity: { delay: i * 0.15 } }}>
              <CssBook book={b} width={i === 1 ? 190 : 160} rotateY={-25 + i * 18} rotateX={6} />
            </motion.div>
          ))}
        </div>
        <p className="absolute bottom-12 left-0 right-0 text-center font-display text-3xl italic text-ivory/80">“Your UPSC library, wherever you prepare.”</p>
      </div>
      <div className="flex items-center justify-center px-5 pb-16 pt-32 lg:pt-24">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
          <h1 className="font-display text-5xl text-ivory">{title}</h1>
          <p className="mt-2 text-mist">{sub}</p>
          <div className="mt-10">{children}</div>
        </motion.div>
      </div>
    </div>
  );
}

function PasswordInput({ id, value, onChange, autoComplete, placeholder }: { id: string; value: string; onChange: (v: string) => void; autoComplete: string; placeholder?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input id={id} type={show ? 'text' : 'password'} className="input pr-12" value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} placeholder={placeholder} required minLength={6} />
      <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-smoke hover:text-ivory" aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={16} /> : <Eye size={16} />}</button>
    </div>
  );
}

function useFinishAuth() {
  const setSession = useAuth((s) => s.setSession);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  return async (token: string, user: User, msg: string) => {
    setSession(token, user);
    await syncAfterLogin();
    toast(msg, `Welcome, ${user.name.split(' ')[0]}.`);
    navigate(params.get('next') || (user.role === 'admin' ? '/admin' : '/account'), { replace: true });
  };
}

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const finish = useFinishAuth();
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setError(''); setLoading(true);
    try { const r = await api.login({ email, password }); await finish(r.token, r.user, 'Signed in'); }
    catch (err) { setError((err as Error).message); setLoading(false); }
  };
  return (
    <AuthShell title="Welcome back" sub="Sign in to continue your UPSC preparation.">
      <form onSubmit={submit} className="space-y-5">
        <div><label htmlFor="email" className="label">Email</label><input id="email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required /></div>
        <div>
          <div className="flex justify-between"><label htmlFor="password" className="label">Password</label><Link to="/forgot-password" className="text-xs text-gold hover:underline">Forgot?</Link></div>
          <PasswordInput id="password" value={password} onChange={setPassword} autoComplete="current-password" />
        </div>
        {error && <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300" role="alert">{error}</p>}
        <button className="btn btn-gold w-full py-4" disabled={loading}>{loading ? <Spinner /> : <>Sign in <ArrowRight size={16} /></>}</button>
        <p className="text-center text-sm text-mist">New here? <Link to="/register" className="text-gold hover:underline">Create an account</Link></p>
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-xs text-mist">
          <p className="mb-2 font-semibold text-ivory">Demo accounts</p>
          <button type="button" className="block hover:text-gold" onClick={() => { setEmail('reader@csbiasbooks.com'); setPassword('reader123'); }}>Customer · reader@csbiasbooks.com</button>
          <button type="button" className="mt-1 block hover:text-gold" onClick={() => { setEmail('admin@csbiasbooks.com'); setPassword('admin123'); }}>Admin · admin@csbiasbooks.com</button>
        </div>
      </form>
    </AuthShell>
  );
}

export function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const finish = useFinishAuth();
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setError(''); setLoading(true);
    try { const r = await api.register(form); await finish(r.token, r.user, 'Account created'); }
    catch (err) { setError((err as Error).message); setLoading(false); }
  };
  const strength = Math.min(4, [/.{8,}/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].filter((r) => r.test(form.password)).length);
  return (
    <AuthShell title="Create your account" sub="Create an account to save wishlists, track orders and check out faster.">
      <form onSubmit={submit} className="space-y-5">
        <div><label htmlFor="name" className="label">Full name</label><input id="name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" required minLength={2} /></div>
        <div><label htmlFor="email" className="label">Email</label><input id="email" type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" required /></div>
        <div>
          <label htmlFor="password" className="label">Password</label>
          <PasswordInput id="password" value={form.password} onChange={(v) => setForm({ ...form, password: v })} autoComplete="new-password" placeholder="At least 6 characters" />
          <div className="mt-2 flex gap-1">{[0, 1, 2, 3].map((i) => <span key={i} className={`h-1 flex-1 rounded-full transition ${i < strength ? (strength > 2 ? 'bg-emerald-400' : 'bg-gold') : 'bg-white/10'}`} />)}</div>
        </div>
        {error && <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300" role="alert">{error}</p>}
        <button className="btn btn-gold w-full py-4" disabled={loading}>{loading ? <Spinner /> : <>Create account <ArrowRight size={16} /></>}</button>
        <p className="text-center text-sm text-mist">Already a member? <Link to="/login" className="text-gold hover:underline">Sign in</Link></p>
      </form>
    </AuthShell>
  );
}

export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [done, setDone] = useState<{ message: string; link?: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true); setError('');
    try { const r = await api.forgot(email); setDone({ message: r.message, link: r.devResetLink }); }
    catch (err) { setError((err as Error).message); }
    setLoading(false);
  };
  return (
    <AuthShell title="Forgot password?" sub="Enter your email and we'll send you a link to reset it.">
      {done ? (
        <div className="space-y-4 rounded-3xl border border-gold/30 bg-gold/5 p-6">
          <Mail className="text-gold" />
          <p className="text-ivory">{done.message}</p>
          {done.link && (
            <p className="text-xs text-mist">Development mode (no email service configured): <a href={done.link.replace(/^https?:\/\/[^/]+/, '')} className="break-all text-gold underline">open the reset link</a></p>
          )}
          <Link to="/login" className="btn btn-ghost">Back to sign in</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          <div><label htmlFor="email" className="label">Email</label><input id="email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
          {error && <p className="text-sm text-red-300">{error}</p>}
          <button className="btn btn-gold w-full py-4" disabled={loading}>{loading ? <Spinner /> : 'Send reset link'}</button>
          <p className="text-center text-sm text-mist"><Link to="/login" className="text-gold hover:underline">Back to sign in</Link></p>
        </form>
      )}
    </AuthShell>
  );
}

export function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const finish = useFinishAuth();
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setError('');
    if (password !== confirm) return setError('Passwords do not match.');
    setLoading(true);
    try { const r = await api.reset(token, password); await finish(r.token, r.user, 'Password updated'); }
    catch (err) { setError((err as Error).message); setLoading(false); }
  };
  return (
    <AuthShell title="Choose a new password" sub="Make it memorable — and at least 6 characters long.">
      {!token ? <p className="text-red-300">This reset link is missing its token. <Link to="/forgot-password" className="text-gold underline">Request a new one</Link>.</p> : (
        <form onSubmit={submit} className="space-y-5">
          <div><label htmlFor="pw" className="label">New password</label><PasswordInput id="pw" value={password} onChange={setPassword} autoComplete="new-password" /></div>
          <div><label htmlFor="pw2" className="label">Confirm password</label><PasswordInput id="pw2" value={confirm} onChange={setConfirm} autoComplete="new-password" /></div>
          {error && <p className="text-sm text-red-300" role="alert">{error}</p>}
          <button className="btn btn-gold w-full py-4" disabled={loading}>{loading ? <Spinner /> : <><KeyRound size={16} /> Reset password</>}</button>
        </form>
      )}
    </AuthShell>
  );
}
