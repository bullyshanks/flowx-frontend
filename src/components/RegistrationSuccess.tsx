'use client';

import Link from 'next/link';
import { CheckCircle2, MessageCircle, LogIn } from 'lucide-react';
import { whatsappLink } from '@/lib/utils';

/**
 * Shown in place of the vendor/rider signup form once the application is
 * saved. It used to be a 2-second toast followed by a jump to /login, which
 * the client read as "nothing happened" — and with no SMS gateway there was
 * no phone confirmation either. WhatsApp click-to-chat stands in for that:
 * the applicant sends FlowX a pre-filled message, so the admin gets a heads-up
 * and the applicant has a confirmation thread on their phone.
 */
export default function RegistrationSuccess({
  kind, name, zoneName,
}: {
  kind: 'Vendor' | 'Rider';
  name: string;
  zoneName?: string;
}) {
  const message =
    `Hi FlowX, I just registered as a ${kind.toLowerCase()} on your website.\n` +
    `Name: ${name}` +
    (zoneName ? `\nArea: ${zoneName}` : '');

  return (
    <div role="status" aria-live="polite" className="bg-navy rounded-3xl p-9 border border-white/8 text-center">
      <div className="w-16 h-16 mx-auto mb-5 rounded-2xl bg-flowgreen/15 flex items-center justify-center">
        <CheckCircle2 size={34} className="text-flowgreen" />
      </div>
      <div className="font-syne font-bold text-2xl text-white mb-2">Registration received</div>
      <p className="text-white/65 text-sm leading-relaxed mb-6">
        Thanks, {name.split(' ')[0]}. Your {kind.toLowerCase()} application for Flow<span className="x-green">X</span>
        {zoneName ? <> in <span className="text-white font-semibold">{zoneName}</span></> : null} is
        awaiting admin approval — usually within 24 hours.
      </p>

      <ol className="text-left text-[13px] text-white/70 space-y-2.5 mb-7 bg-white/[0.04] rounded-2xl p-5 list-decimal list-inside">
        <li>Our team reviews your application.</li>
        <li>Once approved, sign in with your phone number and password.</li>
        <li>Upload your CNIC and a selfie for KYC — then you can start taking orders.</li>
      </ol>

      <a
        href={whatsappLink(message)}
        target="_blank"
        rel="noopener noreferrer"
        className="w-full py-3.5 mb-3 bg-[#25D366] rounded-2xl text-white font-bold text-[15px] flex items-center justify-center gap-2 hover:-translate-y-0.5 transition"
      >
        <MessageCircle size={18} /> Confirm on WhatsApp
      </a>
      <p className="text-white/40 text-[11px] mb-5">
        We don&apos;t send SMS yet — message us on WhatsApp to get a confirmation on your phone.
      </p>

      <Link
        href={`/login?role=${kind.toLowerCase()}`}
        className="inline-flex items-center gap-1.5 text-cyan2 text-sm font-semibold hover:underline"
      >
        <LogIn size={15} /> Go to Sign In
      </Link>
    </div>
  );
}
