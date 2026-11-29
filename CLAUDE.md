# FlowX Frontend

Water delivery platform web app for FlowX (Karachi, Pakistan). Brand: "Flow**X**" — the X is ALWAYS rendered green + italic via the `.x-green` CSS class, e.g. `Flow<span className="x-green">X</span>`. Never break this convention.

## Tech Stack
- Next.js 14 (App Router) + TypeScript
- Tailwind CSS
- Zustand (cart + auth state, persisted to localStorage)
- Axios (API client with JWT interceptor)
- react-hot-toast, lucide-react
- Deployed on **Azure App Service** (Vercel and Railway were decommissioned 2026-08-14 — do not reference them, both projects are deleted)

## Brand Colors (tailwind.config.ts)
```
navy        #0A1628   primary dark bg
electric    #1E88E5   primary blue accent
flowgreen   #22C55E   brand green (the X, success states)
cyan2       #29B6F6   bright accent
soft        #F0F7FF   light bg
```

## Folder Structure — 4 audiences in one app
```
src/app/
  page.tsx              Customer homepage (hero, features, products, testimonials, contact)
  cart/page.tsx          Multi-product cart + checkout (separate from quick-order)
  track/page.tsx         Public order tracking — requires order number + last 4 digits of the order's phone (second factor against enumeration; deep-linkable via ?order=&phone=)
  login/page.tsx         Phone + password for every role. Customer/Vendor/Rider tabs (cosmetic — the account's real role picks the redirect), customer "Create account" mode, ?role= / ?mode=register / ?next= deep links
  vendor/page.tsx         PUBLIC vendor registration form — product checkboxes (from /api/products), on-site success screen with WhatsApp confirm
  rider/page.tsx          PUBLIC rider registration form
  account/                AUTH-PROTECTED customer account: profile/, orders/ (order history, links into /track with phone pre-filled)
  vendor-portal/          AUTH-PROTECTED vendor dashboard (mobile-first, bottom nav)
    layout.tsx, dashboard/, orders/, profile/
  rider-portal/           AUTH-PROTECTED rider dashboard (mirrors vendor-portal)
    layout.tsx, dashboard/, orders/, profile/
  admin/                  AUTH-PROTECTED admin panel (sidebar nav)
    layout.tsx, dashboard/, orders/, vendors/, subscriptions/, products/, finance/, settings/
  payment/result/page.tsx Gateway return page — polls payment status, never trusts the URL's ?status=
src/components/
  Navbar, Hero, Features, HowItWorks, Products, Testimonials, Contact, CTAFooter, Logo, CornerPopup
  ReferralCapture.tsx     Mounted once in root layout — stashes ?ref=<code> from any page into localStorage for the login page to pick up later
  PushRegistrar.tsx       Mounted once in root layout — registers the service worker + Web Push subscription after login
  admin/ui.tsx            Shared primitives: StatCard, Table, StatusBadge, Button, EmptyState — used by BOTH /admin and /vendor-portal
src/lib/
  api.ts                  Axios instance, attaches JWT from localStorage, clears on 401
  services.ts             Customer-facing API calls (products, orders, auth, subscriptions, referral, push)
  admin-services.ts       Admin-only API calls
  vendor-portal-services.ts  Vendor-only API calls
  auth-store.ts           Zustand — user, token, setAuth(), logout()
  cart-store.ts           Zustand — items, addItem/removeItem/updateQuantity, subtotal(), count()
  push.ts                 registerPush() — service worker registration + VAPID subscribe flow
  utils.ts                formatPrice, formatDate, validatePhone (PK phone regex)
src/types/index.ts        TypeScript types mirroring backend Prisma models
public/sw.js               Service worker — handles push + notificationclick events
```

## Auth & Routing Behavior
- **No OTP/SMS anywhere** (client decision, 2026-11). Everyone signs in with phone + password; customers self-register on `/login?mode=register`. A user with no password (old OTP-era accounts) or a forgotten one gets a temporary password from **Admin → Settings → Reset a user's password**.
- Login redirects by the account's real role (`roleHome()` in `utils.ts`): CUSTOMER → `?next=` or `/`, VENDOR → `/vendor-portal/dashboard`, RIDER → `/rider-portal/dashboard`, ADMIN → `/admin/dashboard`. Pending/rejected vendors and riders get the backend's 403 message.
- Navbar always shows **Sign In** (every width) when signed out, and an account menu for every role when signed in. It also logs out a persisted user whose JWT is missing/expired, and `api.ts` calls `useAuthStore.logout()` on any 401 — clearing only `flowx_token` used to leave a stale name in the navbar with no way to sign in.
- `/admin/*` and `/vendor-portal/*` are protected in their `layout.tsx` — reads `useAuthStore`, redirects non-matching roles.
- Cart page (`/cart`) reads/writes `useCartStore`; guards against SSR hydration mismatch with a `mounted` state flag since cart loads from localStorage.

## Ordering — two parallel flows (intentional, don't merge)
1. **Quick Order** — single product, inline form in the `Products` component on homepage. Fast, no cart needed.
2. **Cart** — "Add to Cart" button on each product card → `/cart` → multi-product checkout. Both flows call the same `ordersApi.place()` backend endpoint; cart just batches multiple `items[]`.

## Environment Variables
```
NEXT_PUBLIC_API_URL=https://app-flowx-api-sh42.azurewebsites.net/api
NEXT_PUBLIC_WHATSAPP=923158374442
NEXT_PUBLIC_VAPID_PUBLIC_KEY=...   # matches flowx-backend's VAPID_PUBLIC_KEY, leave unset to disable push prompts
```

## Error Tracking (Sentry)
- Config lives in `sentry.{client,server,edge}.config.ts`, sharing `src/lib/sentry-shared.ts`. `instrumentation.ts` loads the server/edge ones — this needs `experimental.instrumentationHook` in `next.config.js` on Next 14.
- **Disabled unless `NEXT_PUBLIC_SENTRY_DSN` is set.** `next.config.js` only wraps with `withSentryConfig` when the DSN exists, so builds without it are untouched (and ~79 kB lighter).
- `beforeSend` strips query strings, headers and cookies, drops console breadcrumbs, and reduces `user` to `{ id, role }` — never the phone number. `auth-store.ts` sets that on login and clears it on logout.
- **Session Replay is deliberately off** — it records the DOM, which here means addresses, phone numbers and CNIC uploads.
- `tunnelRoute: '/monitoring'` proxies events through our own domain so ad blockers don't eat error reports.
- `sentry.client.config.ts` warns it's deprecated in favour of `instrumentation-client.ts` — that needs Next 15.3, so it stays until the Next upgrade.

## Deployment (Azure App Service)
- **Live**: https://app-flowx-web-sh42.azurewebsites.net (API: `app-flowx-api-sh42`)
- Resource group `rg-flowx`, same Azure for Students subscription as the backend — see the backend's CLAUDE.md for shared infra notes (Key Vault, B1 plan, restart/rotation gotchas).
- **Deploy**: push to `claude/azure-web-app-deployment-da5789` → GitHub Actions (`.github/workflows/azure-deploy.yml`) builds and deploys, then polls the site for a 200. That branch is the deploy branch; **pushing to `main` does NOT deploy anything.**
- Auth is OIDC federated credentials **pinned to that exact branch name**. Renaming the branch (e.g. to something tidier than the `claude/...` name) requires updating the Azure AD app's federated credential subject to match, or pushes silently stop deploying.

### The build runs in CI, not on App Service
`output: 'standalone'` in `next.config.js` plus a runner build is deliberate. Building in place on the B1 took the site down for the whole build (503) and wedged for 46 minutes under memory pressure — both apps share one 1-vCore plan. Don't set `SCM_DO_BUILD_DURING_DEPLOYMENT=true` on this app again.

Consequence: `NEXT_PUBLIC_*` are inlined at build time, so they live in `.github/workflows/azure-deploy.yml`, **not** App Service app settings. Changing the API URL or the VAPID public key means editing the workflow and pushing.

### Gotchas
- Startup command is `node server.js` (standalone bundle), not `npm start`.
- `standalone` excludes `public/` and `.next/static` by design — the workflow copies them in. Skip that and the site boots with no CSS.
- A failed deploy leaves `wwwroot` half-written with no rollback (B1 has no deployment slots). Symptom: container exits 1, logs say `Could not find build manifest file`. Fix is to redeploy, not restart.

## Known Gotchas (already hit these — don't repeat)
- Backend CORS requires the exact deployed frontend origin in its `FRONTEND_URL` env var (set on the backend's Azure Key Vault/app settings, not here) — if login/API calls fail with CORS errors in browser console, that's a backend-side fix, not frontend. The backend now refuses to boot with a `'*'` CORS fallback in production, so this can't silently pass either.
- Products/order forms must respect each product's `minQuantity` (e.g. 19L Dispenser min 3, Refill min 4) — both quick-order and cart quantity steppers enforce this.
- No cart persistence bugs: `cart-store.ts` uses `createJSONStorage` with an SSR-safe no-op fallback — don't remove this or the app breaks on server render.
- `/track` requires both the order number AND the last 4 digits of the order's phone — a plain order-number-only link will 400. Deep links from `account/orders` and `payment/result` pass the phone automatically when it's known (logged-in user's `user.phone`, or the guest phone stashed in localStorage at checkout via `rememberGuestPayment`).
- Customer area pickers (`ZoneOptions` + `ZoneHint`) grey out zones with no approved+KYC'd vendor and explain why with a WhatsApp link. That's deliberate (client chose blocking over accepting undeliverable orders, 2026-11). If every zone is grey, nobody can order: approve a vendor and their KYC in Admin.
- `productsApi.getZones()` retries network errors/5xx/429. Use `apiErrorMessage()` for error toasts so the real reason (timeout, unreachable, server message) shows.
- The CSP's `connect-src 'self' https:` blocks a plain-http API, so a local `next start` against `http://localhost:4000` fails every API call. When testing locally, use Playwright with `bypassCSP: true`.

## Client Change History (context for future requests)
- Brand X must always be green+italic (client-mandated, applies everywhere including admin/vendor portal).
- Client wanted a Daraz-style non-blocking corner popup for Customer/Vendor choice (NOT a full-screen gate) — see `CornerPopup.tsx`.
- Vendor system: register (picks the products they supply) → PENDING → admin approves (no SMS: the admin tells them on WhatsApp) → they sign in, submit KYC → accept zone- and product-matched orders only.
- 2026-11: OTP/SMS dropped entirely in favour of phone + password; Sign In added to the navbar on every page.
