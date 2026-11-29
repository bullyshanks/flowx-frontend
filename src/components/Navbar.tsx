'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ShoppingCart, Menu, X, Repeat, LogOut, Package, User as UserIcon, LayoutDashboard, LogIn } from 'lucide-react';
import Logo from './Logo';
import { useCartStore } from '@/lib/cart-store';
import { useAuthStore } from '@/lib/auth-store';
import { roleHome, roleLabel, isTokenExpired } from '@/lib/utils';

const links = [
  { href: '/#home', label: 'Home' },
  { href: '/#products', label: 'Products' },
  { href: '/#how', label: 'How It Works' },
  { href: '/#features', label: 'Why Us' },
  { href: '/vendor', label: 'Become a Vendor' },
  { href: '/rider', label: 'Become a Rider' },
  { href: '/track', label: 'Track Order' },
  { href: '/#contact', label: 'Contact' },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const cartCount = useCartStore((s) => s.count());
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  // Only reflect persisted (localStorage) store values after mount,
  // so the first client render matches the server render and we avoid
  // hydration mismatches (#418 / #423).
  useEffect(() => setMounted(true), []);

  // A persisted user whose token is gone or expired (JWT_EXPIRES_IN is 1 day)
  // is not signed in. Without this the navbar kept showing their name — and
  // no Sign In button — until something happened to make a 401 request.
  useEffect(() => {
    if (!mounted || !user) return;
    let token: string | null = null;
    try { token = localStorage.getItem('flowx_token'); } catch { /* storage disabled */ }
    if (isTokenExpired(token)) logout();
  }, [mounted, user, logout]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const showCartBadge = mounted && cartCount > 0;
  const showUser = mounted && user;

  // Every role gets a real account menu. Vendors, riders and admins used to
  // get a bare name button that silently logged them out on click.
  const accountLinks = !user
    ? []
    : user.role === 'CUSTOMER'
      ? [
          { href: '/account/orders', label: 'My Orders', icon: Package },
          { href: '/account/subscriptions', label: 'My Subscriptions', icon: Repeat },
          { href: '/account/profile', label: 'My Profile', icon: UserIcon },
        ]
      : [{ href: roleHome(user.role), label: `${roleLabel(user.role)} Dashboard`, icon: LayoutDashboard }];

  return (
    <>
      <nav
        className={`fixed top-0 left-0 right-0 z-[1000] flex items-center justify-between px-[6vw] transition-all backdrop-blur-2xl border-b border-white/[0.06] ${
          scrolled ? 'py-2.5 shadow-2xl' : 'py-4'
        }`}
        style={{ background: 'rgba(10,22,40,0.92)' }}
      >
        <Logo />

        <ul className="hidden lg:flex items-center gap-6 xl:gap-8 list-none">
          {links.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className="text-white/75 text-sm font-medium hover:text-white transition-colors"
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2.5">
          <Link
            href="/cart"
            className="relative bg-white/10 border border-white/15 text-white p-2.5 rounded-xl hover:bg-white/[0.18] transition"
          >
            <ShoppingCart size={18} />
            {showCartBadge && (
              <span className="absolute -top-1.5 -right-1.5 bg-flowgreen text-white text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </Link>

          {showUser ? (
            <div className="relative">
              <button
                onClick={() => setAccountMenuOpen((v) => !v)}
                aria-haspopup="menu"
                aria-expanded={accountMenuOpen}
                className="hidden sm:inline-flex items-center gap-1.5 bg-white/10 text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-white/15 transition"
              >
                <UserIcon size={15} /> {user.name?.split(' ')[0]} ▾
              </button>
              {accountMenuOpen && (
                <>
                  <div className="fixed inset-0 z-[1001]" onClick={() => setAccountMenuOpen(false)} />
                  <div role="menu" className="absolute right-0 top-full mt-2 w-56 bg-navy border border-white/10 rounded-xl shadow-2xl overflow-hidden z-[1002]">
                    <div className="px-4 py-3 border-b border-white/[0.06]">
                      <div className="text-white text-sm font-semibold truncate">{user.name}</div>
                      <div className="text-white/45 text-[11px] uppercase tracking-wide">{roleLabel(user.role)} account</div>
                    </div>
                    {accountLinks.map((l) => (
                      <Link
                        key={l.href}
                        href={l.href}
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-3 text-sm text-white/80 hover:bg-white/5 hover:text-white transition no-underline"
                      >
                        <l.icon size={15} /> {l.label}
                      </Link>
                    ))}
                    <button
                      onClick={() => { setAccountMenuOpen(false); logout(); }}
                      className="w-full flex items-center gap-2.5 px-4 py-3 text-sm text-white/80 hover:bg-white/5 hover:text-white transition border-t border-white/[0.06]"
                    >
                      <LogOut size={15} /> Sign Out
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            // Visible at every width — on phones too, not only inside the
            // hamburger menu — so an existing customer/vendor/rider always
            // has a way back in.
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 bg-gradient-to-br from-electric to-flowgreen text-white px-4 sm:px-5 py-2.5 rounded-xl text-sm font-semibold hover:-translate-y-0.5 transition whitespace-nowrap"
            >
              <LogIn size={15} /> Sign In
            </Link>
          )}

          <button
            className="lg:hidden text-white p-1.5"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={24} />
          </button>
        </div>
      </nav>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[1001] bg-navy p-[100px_6vw_40px] flex flex-col">
          <button
            className="absolute top-6 right-6 text-white p-2"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
          >
            <X size={28} />
          </button>
          <ul className="list-none">
            {links.map((l) => (
              <li key={l.href} className="py-4 border-b border-white/[0.06]">
                <Link
                  href={l.href}
                  onClick={() => setMobileOpen(false)}
                  className="text-white font-syne font-semibold text-2xl no-underline"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          {showUser ? (
            <div className="mt-8 flex flex-col gap-3">
              <div className="text-white/50 text-xs uppercase tracking-wide">
                Signed in as {user.name} · {roleLabel(user.role)}
              </div>
              {accountLinks.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2.5 text-white font-semibold text-lg no-underline"
                >
                  <l.icon size={18} /> {l.label}
                </Link>
              ))}
              <button
                onClick={() => { setMobileOpen(false); logout(); }}
                className="mt-2 text-center bg-white/10 text-white py-4 rounded-xl font-bold"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="mt-8 text-center bg-gradient-to-br from-electric to-flowgreen text-white py-4 rounded-xl font-bold"
            >
              Sign In →
            </Link>
          )}
        </div>
      )}
    </>
  );
}
