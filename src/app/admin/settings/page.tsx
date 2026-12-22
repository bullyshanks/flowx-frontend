'use client';

import { useState } from 'react';
import { Settings, User, Phone, Mail, KeyRound, Copy, MessageCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthStore } from '@/lib/auth-store';
import { PageHeader, Button } from '@/components/admin/ui';
import { adminApi } from '@/lib/admin-services';
import { apiErrorMessage } from '@/lib/services';
import { validatePhone } from '@/lib/utils';

// With OTP gone, this is how a customer/vendor/rider who has no password
// (anyone the old OTP flow created) or forgot theirs gets back in: the admin
// generates a temporary one and sends it to them, e.g. on WhatsApp.
function ResetPasswordCard() {
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ name: string; role: string; phone: string; tempPassword: string } | null>(null);

  const reset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validatePhone(phone)) return toast.error('Enter a valid Pakistani phone number');
    setBusy(true);
    setResult(null);
    try {
      const data = await adminApi.resetUserPassword(phone);
      setResult({ ...data.user, phone, tempPassword: data.tempPassword });
      setPhone('');
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not reset password'));
    } finally {
      setBusy(false);
    }
  };

  // wa.me wants the number in international form without the plus: 03xx → 923xx.
  const waNumber = (p: string) => p.replace(/[\s-]/g, '').replace(/^\+?92/, '').replace(/^0/, '92').replace(/^3/, '923');
  const waMessage = (r: NonNullable<typeof result>) =>
    `Hi ${r.name.split(' ')[0]}, your FlowX temporary password is: ${r.tempPassword}\n` +
    `Sign in at ${typeof window !== 'undefined' ? window.location.origin : ''}/login with your phone number and this password.`;

  return (
    <div className="bg-navy border border-white/[0.08] rounded-2xl p-6 lg:col-span-2">
      <h3 className="font-syne font-bold text-white text-lg mb-1.5 flex items-center gap-2">
        <KeyRound size={18} className="text-cyan2" /> Reset a user&apos;s password
      </h3>
      <p className="text-white/50 text-sm mb-5">
        For a customer, vendor or rider who can&apos;t sign in. Generates a temporary password and signs them
        out everywhere. Admin passwords can&apos;t be reset here.
      </p>
      <form onSubmit={reset} className="flex flex-col sm:flex-row gap-3 max-w-xl">
        <input
          type="tel"
          placeholder="03001234567"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          aria-label="User's phone number"
          className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:border-electric outline-none"
        />
        <Button type="submit" disabled={busy}>{busy ? 'Resetting…' : 'Generate temporary password'}</Button>
      </form>

      {result && (
        <div className="mt-5 p-4 rounded-xl border border-flowgreen/30 bg-flowgreen/10 max-w-xl">
          <div className="text-white text-sm mb-2">
            Temporary password for <span className="font-semibold">{result.name}</span>{' '}
            <span className="text-white/50">({result.role.toLowerCase()})</span>:
          </div>
          <div className="flex items-center gap-2 mb-3">
            <code className="font-mono text-lg text-flowgreen tracking-wider">{result.tempPassword}</code>
            <button
              type="button"
              aria-label="Copy password"
              onClick={() => navigator.clipboard?.writeText(result.tempPassword).then(() => toast.success('Copied'))}
              className="text-white/60 hover:text-white p-1"
            >
              <Copy size={15} />
            </button>
          </div>
          <a
            href={`https://wa.me/${waNumber(result.phone)}?text=${encodeURIComponent(waMessage(result))}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#25D366] hover:underline"
          >
            <MessageCircle size={15} /> Send it to them on WhatsApp
          </a>
          <p className="text-white/40 text-[11px] mt-2">Shown once — it isn&apos;t stored anywhere you can see it again.</p>
        </div>
      )}
    </div>
  );
}

export default function AdminSettingsPage() {
  const user = useAuthStore((s) => s.user);

  return (
    <>
      <PageHeader title="Settings" subtitle="Account and system info" />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-navy border border-white/[0.08] rounded-2xl p-6">
          <h3 className="font-syne font-bold text-white text-lg mb-5 flex items-center gap-2">
            <User size={18} className="text-electric" /> Your Account
          </h3>
          <dl className="space-y-3.5">
            {[
              { label: 'Name', value: user?.name, icon: User },
              { label: 'Phone', value: user?.phone, icon: Phone },
              { label: 'Email', value: user?.email || '—', icon: Mail },
              { label: 'Role', value: user?.role, icon: Settings },
            ].map((row) => (
              <div key={row.label} className="flex items-center gap-3 py-2 border-b border-white/[0.05] last:border-0">
                <div className="w-9 h-9 rounded-lg bg-white/5 flex items-center justify-center">
                  <row.icon size={15} className="text-cyan2" />
                </div>
                <div className="flex-1">
                  <dt className="text-[11px] text-white/45 uppercase tracking-wide">{row.label}</dt>
                  <dd className="text-sm text-white font-semibold mt-0.5">{row.value}</dd>
                </div>
              </div>
            ))}
          </dl>
        </div>

        <div className="bg-navy border border-white/[0.08] rounded-2xl p-6">
          <h3 className="font-syne font-bold text-white text-lg mb-5 flex items-center gap-2">
            <Settings size={18} className="text-flowgreen" /> System Info
          </h3>
          <dl className="space-y-3.5 text-sm">
            <div className="flex justify-between py-2 border-b border-white/[0.05]">
              <dt className="text-white/55">API URL</dt>
              <dd className="text-white font-mono text-xs">{process.env.NEXT_PUBLIC_API_URL}</dd>
            </div>
            <div className="flex justify-between py-2 border-b border-white/[0.05]">
              <dt className="text-white/55">Brand</dt>
              <dd className="text-white">FlowX</dd>
            </div>
            <div className="flex justify-between py-2 border-b border-white/[0.05]">
              <dt className="text-white/55">WhatsApp</dt>
              <dd className="text-white font-mono text-xs">+{process.env.NEXT_PUBLIC_WHATSAPP}</dd>
            </div>
            <div className="flex justify-between py-2">
              <dt className="text-white/55">Version</dt>
              <dd className="text-white">1.0.0</dd>
            </div>
          </dl>
        </div>

        <ResetPasswordCard />
      </div>
    </>
  );
}
