// ─── Formatters & helpers ──

export const formatPrice = (amount: number | string): string => {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  return `Rs. ${num.toLocaleString('en-PK', { maximumFractionDigits: 0 })}`;
};

export const formatDate = (date: string | Date): string =>
  new Date(date).toLocaleDateString('en-PK', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

// Date without time — for periods, settlement rows, ledger dates
export const formatDateOnly = (date: string | Date): string =>
  new Date(date).toLocaleDateString('en-PK', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

export const cn = (...classes: (string | false | null | undefined)[]): string =>
  classes.filter(Boolean).join(' ');

export const validatePhone = (phone: string): boolean =>
  /^(\+92|0)?3\d{9}$/.test(phone.replace(/\s|-/g, ''));

// ─── Roles & contact ──

/** Where each role lands after signing in, and what the navbar's account menu links to. */
export const roleHome = (role: string | undefined): string => {
  switch (role) {
    case 'ADMIN': return '/admin/dashboard';
    case 'VENDOR': return '/vendor-portal/dashboard';
    case 'RIDER': return '/rider-portal/dashboard';
    default: return '/';
  }
};

export const roleLabel = (role: string | undefined): string =>
  ({ ADMIN: 'Admin', VENDOR: 'Vendor', RIDER: 'Rider', CUSTOMER: 'Customer' } as Record<string, string>)[role || ''] || 'Account';

/** wa.me click-to-chat link to FlowX's own WhatsApp, optionally with a pre-filled message. */
export const whatsappLink = (message?: string): string => {
  const wa = process.env.NEXT_PUBLIC_WHATSAPP || '923158374442';
  return `https://wa.me/${wa}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
};

/**
 * Whether a stored JWT is missing or past its `exp`. Only reads the payload —
 * the server still verifies the signature on every request; this just stops
 * the UI from showing someone as signed in on a token that's already dead.
 */
export const isTokenExpired = (token: string | null | undefined): boolean => {
  if (!token) return true;
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
};
