import type { Zone } from '@/types';
import { whatsappLink } from '@/lib/utils';

/**
 * <option> list for a customer-facing area picker.
 *
 * Zones with no approved vendor are shown but disabled: hiding them would
 * leave someone in DHA wondering why their area is missing from a site that
 * lists it in the footer, and "not available yet" is the honest answer.
 *
 * Only for ordering. Vendor and rider signup must keep every zone selectable —
 * signing up in an uncovered area is exactly how it becomes covered, and
 * disabling those would make the gap permanent.
 */
export default function ZoneOptions({ zones }: { zones: Zone[] }) {
  return (
    <>
      {zones.map((z) => {
        const unavailable = z.isServiceable === false;
        return (
          <option key={z.id} value={z.id} disabled={unavailable} className="bg-navy2">
            {z.name}
            {unavailable ? ' — not available yet' : ''}
          </option>
        );
      })}
    </>
  );
}

/**
 * One-line explanation under a customer area picker for the greyed-out zones.
 * A disabled option with no reason reads as a broken form (client feedback,
 * 2026-11) — this says why, and gives a way to ask about their area.
 * Renders nothing while every zone is serviceable.
 */
export function ZoneHint({ zones }: { zones: Zone[] }) {
  const unavailable = zones.filter((z) => z.isServiceable === false).length;
  if (!zones.length || !unavailable) return null;
  const none = unavailable === zones.length;
  return (
    <p className="text-[11px] text-white/50 mt-2 leading-relaxed">
      {none
        ? 'We are onboarding delivery partners and are not delivering in any area just yet. '
        : 'Greyed-out areas have no delivery partner yet, so we can’t deliver there for now. '}
      <a
        href={whatsappLink('Hi FlowX, when will you deliver to my area?')}
        target="_blank"
        rel="noopener noreferrer"
        className="text-cyan2 hover:underline"
      >
        Ask us on WhatsApp
      </a>{' '}
      and we&apos;ll let you know when we reach you.
    </p>
  );
}
