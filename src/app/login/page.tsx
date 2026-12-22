'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Phone, Lock, Loader2, User as UserIcon, ShoppingBag, Store, Bike } from 'lucide-react';
import toast from 'react-hot-toast';
import Navbar from '@/components/Navbar';
import { Footer } from '@/components/CTAFooter';
import { authApi, apiErrorMessage } from '@/lib/services';
import { useAuthStore } from '@/lib/auth-store';
import { validatePhone, roleHome, roleLabel, whatsappLink } from '@/lib/utils';
import { REFERRAL_STORAGE_KEY } from '@/components/ReferralCapture';
import type { User } from '@/types';

// Phone + password for everyone. OTP was removed (no SMS gateway, and the
// client decided against OTP/SMS), so customers now register with a password
// here too. The role tabs only shape the page — the account's real role
// decides where the user lands, so picking the wrong tab can't misroute or
// lock anyone out. Admins sign in from any tab.
type PickRole = 'CUSTOMER' | 'VENDOR' | 'RIDER';
type Mode = 'signin' | 'register';

const ROLES: { value: PickRole; label: string; icon: typeof ShoppingBag }[] = [
  { value: 'CUSTOMER', label: 'Customer', icon: ShoppingBag },
  { value: 'VENDOR', label: 'Vendor', icon: Store },
  { value: 'RIDER', label: 'Rider', icon: Bike },
];

// Only same-site paths — never an absolute URL — so ?next= can't be used to
// bounce someone off to another site after they sign in.
const safeNext = (next: string | null): string | null =>
  next && next.startsWith('/') && !next.startsWith('//') ? next : null;

export default function LoginPage() {
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);

  const [role, setRole] = useState<PickRole>('CUSTOMER');
  const [mode, setMode] = useState<Mode>('signin');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [referralCode, setReferralCode] = useState('');
  const [next, setNext] = useState<string | null>(null);

  // Deep links: ?role=vendor|rider|customer, ?mode=register, ?next=/path, and
  // ?ref=<code> (or one ReferralCapture stashed from another page). Read off
  // the URL directly rather than useSearchParams to avoid a Suspense boundary.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const r = params.get('role')?.toUpperCase();
    if (r === 'VENDOR' || r === 'RIDER' || r === 'CUSTOMER') setRole(r);
    if (params.get('mode') === 'register') setMode('register');
    setNext(safeNext(params.get('next')));
    const ref = params.get('ref') || localStorage.getItem(REFERRAL_STORAGE_KEY);
    if (ref) setReferralCode(ref);
  }, []);

  const finish = (token: string, user: User, greeting: string) => {
    setAuth(token, user);
    toast.success(greeting);
    if (user.role !== role && user.role !== 'ADMIN') {
      toast(`This number is registered as a ${roleLabel(user.role)} — taking you there.`, { icon: 'ℹ️' });
    }
    const dest = user.role === 'CUSTOMER' && next ? next : roleHome(user.role);
    setTimeout(() => router.push(dest), 600);
  };

  const signIn = async () => {
    if (!validatePhone(phone)) return toast.error('Please enter a valid Pakistani phone number');
    if (!password) return toast.error('Please enter your password');
    setLoading(true);
    try {
      const data = await authApi.login(phone, password);
      finish(data.token, data.user, `Welcome back, ${data.user.name}!`);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Sign in failed'));
    } finally {
      setLoading(false);
    }
  };

  const register = async () => {
    if (!name.trim()) return toast.error('Please enter your name');
    if (!validatePhone(phone)) return toast.error('Please enter a valid Pakistani phone number');
    if (password.length < 6) return toast.error('Password must be at least 6 characters');
    setLoading(true);
    try {
      const data = await authApi.registerCustomer({
        name: name.trim(), phone, password,
        ...(referralCode && { referralCode }),
      });
      localStorage.removeItem(REFERRAL_STORAGE_KEY);
      finish(data.token, data.user, `Welcome to FlowX, ${data.user.name}!`);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not create your account'));
    } finally {
      setLoading(false);
    }
  };

  const isRegister = role === 'CUSTOMER' && mode === 'register';
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isRegister) register(); else signIn();
  };

  return (
    <>
      <Navbar />
      <section className="min-h-screen pt-32 pb-24 px-[6vw] bg-navy flex items-center relative overflow-hidden">
        <div className="absolute inset-0 hero-bg opacity-50" />
        <div className="relative z-10 w-full max-w-md mx-auto">
          <div className="text-center mb-8">
            <h1 className="font-syne text-4xl font-extrabold text-white mb-2">
              {isRegister ? <>Create your <span className="text-electric">account</span></> : <>Welcome <span className="text-electric">back</span></>}
            </h1>
            <p className="text-white/55 text-sm">
              {isRegister ? 'Order faster and manage subscriptions on ' : 'Sign in to your '}
              Flow<span className="x-green">X</span>{isRegister ? '' : ' account'}
            </p>
          </div>

          <form onSubmit={submit} className="bg-white/[0.06] border border-white/10 rounded-3xl p-8 backdrop-blur-2xl">
            <div className="field-label mb-2">I am a</div>
            <div role="tablist" aria-label="Account type" className="grid grid-cols-3 gap-1.5 mb-6 bg-white/[0.06] rounded-xl p-1">
              {ROLES.map((r) => (
                <button
                  key={r.value}
                  type="button"
                  role="tab"
                  aria-selected={role === r.value}
                  onClick={() => { setRole(r.value); if (r.value !== 'CUSTOMER') setMode('signin'); }}
                  className={`py-2.5 rounded-lg text-[13px] font-semibold transition flex items-center justify-center gap-1.5 ${
                    role === r.value ? 'bg-white/10 text-white' : 'text-white/50 hover:text-white/80'
                  }`}
                >
                  <r.icon size={14} /> {r.label}
                </button>
              ))}
            </div>

            {isRegister && (
              <div className="mb-4">
                <label className="field-label" htmlFor="login-name">Full Name</label>
                <div className="relative">
                  <UserIcon size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" />
                  <input id="login-name" type="text" autoComplete="name" placeholder="Ahmed Khan"
                    value={name} onChange={(e) => setName(e.target.value)} className="field-dark pl-11" />
                </div>
              </div>
            )}

            <div className="mb-4">
              <label className="field-label" htmlFor="login-phone">Phone Number</label>
              <div className="relative">
                <Phone size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" />
                <input id="login-phone" type="tel" autoComplete="tel" placeholder="03001234567"
                  value={phone} onChange={(e) => setPhone(e.target.value)} className="field-dark pl-11" />
              </div>
            </div>

            <div className="mb-5">
              <label className="field-label" htmlFor="login-password">Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" />
                <input id="login-password" type="password"
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  placeholder={isRegister ? 'Min 6 characters' : 'Your password'}
                  value={password} onChange={(e) => setPassword(e.target.value)} className="field-dark pl-11" />
              </div>
            </div>

            {isRegister && (referralCode ? (
              <div className="mb-4 px-4 py-2.5 bg-flowgreen/10 border border-flowgreen/25 rounded-xl text-flowgreen text-xs font-semibold flex items-center justify-between gap-2">
                <span>🎁 Referral code {referralCode} applied — new customers get Rs. 50 off!</span>
                <button type="button" aria-label="Remove referral code"
                  onClick={() => { setReferralCode(''); localStorage.removeItem(REFERRAL_STORAGE_KEY); }}
                  className="text-flowgreen/70 hover:text-flowgreen shrink-0">✕</button>
              </div>
            ) : (
              <details className="mb-4 text-xs text-white/50">
                <summary className="cursor-pointer hover:text-white/70">Have a referral code?</summary>
                <input type="text" placeholder="e.g. FLW8X2K9"
                  onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                  className="field-dark mt-2 text-sm uppercase" />
              </details>
            ))}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-gradient-to-br from-electric to-flowgreen rounded-xl text-white font-bold flex items-center justify-center gap-2 hover:-translate-y-0.5 transition disabled:opacity-50"
            >
              {loading ? <Loader2 className="animate-spin" size={18} /> : isRegister ? 'Create Account' : 'Sign In'}
            </button>

            <div className="text-center mt-6 text-xs text-white/45 space-y-2">
              {role === 'CUSTOMER' && (
                <div>
                  {isRegister ? 'Already have an account? ' : 'New to FlowX? '}
                  <button type="button" onClick={() => setMode(isRegister ? 'signin' : 'register')} className="text-cyan2 hover:underline">
                    {isRegister ? 'Sign in' : 'Create an account'}
                  </button>
                </div>
              )}
              {role === 'VENDOR' && (
                <div>Not registered yet? <a href="/vendor" className="text-cyan2 hover:underline">Register as a Vendor</a></div>
              )}
              {role === 'RIDER' && (
                <div>Not registered yet? <a href="/rider" className="text-cyan2 hover:underline">Register as a Rider</a></div>
              )}
              {!isRegister && (
                <div>
                  Forgot your password, or never set one?{' '}
                  <a href={whatsappLink('Hi FlowX, I need help signing in to my account.')} target="_blank" rel="noopener noreferrer" className="text-cyan2 hover:underline">
                    Message us on WhatsApp
                  </a>
                </div>
              )}
            </div>
          </form>
        </div>
      </section>
      <Footer />
    </>
  );
}
