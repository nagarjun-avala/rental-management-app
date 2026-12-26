# HomeLedger tenant app

Next.js (App Router) app for tenants and home buyers: search homes, read listing pages, send enquiries, report a listing, review and accept leases, give notice, pay rent (online through Razorpay, or record a payment made to the owner), see invoices and the rent statement, and preview repairs and the HomeTrust score. Built with **shadcn/ui** on Tailwind v4, with the HomeLedger palette in light and dark. Part of the [HomeLedger repo](../README.md); it talks to [`server/`](../server).

## Run it

Start the server first (see [server/README.md](../server/README.md)), then:

```bash
cp .env.example .env.local
npm install
npm run dev                   # http://localhost:3000
```

Sign in with `tenant@homeledger.dev` / `password123`. This app accepts only tenant accounts; the owner app is at `NEXT_PUBLIC_OWNER_APP_URL`.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Development server on port 3000 |
| `npm run build` | Production build |
| `npm start` | Serve the production build on port 3000 |
| `npm run typecheck` | `tsc --noEmit` |

## Environment

| Variable | Default | Notes |
|---|---|---|
| `SERVER_API_URL` | `http://localhost:4000` | Where the server is. Browser calls go to `/api/*` on this app and are rewritten to it (`next.config.ts`), so the refresh cookie stays first-party. Server components fetch it directly. |
| `NEXT_PUBLIC_TENANT_APP_URL` | `http://localhost:3000` | Links to the tenant app |
| `NEXT_PUBLIC_OWNER_APP_URL` | `http://localhost:3001` | Links to the owner app |

`NEXT_PUBLIC_*` values are baked in at build time.

## Docker

`Dockerfile` builds a small production image from Next.js standalone output (`NEXT_OUTPUT=standalone` is set only inside the Docker build, so Vercel and `npm start` are unchanged).

```bash
docker build -t homeledger-tenant --build-arg SERVER_API_URL=http://server:4000 .
docker run -p 3000:3000 homeledger-tenant
```

`next build` bakes in the `/api` proxy target and the `NEXT_PUBLIC_*` URLs, so pass them as build args: `SERVER_API_URL`, `NEXT_PUBLIC_TENANT_APP_URL`, `NEXT_PUBLIC_OWNER_APP_URL`, and optionally `GIT_COMMIT` for the version info. Rebuild the image when they change.

## Screens

| Route | Screen | Data |
|---|---|---|
| `/` | Landing page | Real latest listings |
| `/login`, `/register` | Sign in, create a tenant account | Real |
| `/dashboard` | Greeting, rent due, HomeTrust summary, maintenance, rent ledger, enquiries, saved searches, quick search | Lease, rent due, rent ledger, enquiries, saved searches and listings are real; score and tickets are sample (Phases 3 and 4) |
| `/search` | Find a home: filters, sort, results, save search | Real |
| `/listings/[id]` | Listing page: photos, facts, owner, apply or enquire, report this listing | Real (owner score sample, Phase 4) |
| `/leases/[id]` | Lease terms, parties, timeline; accept, decline, give notice | Real |
| `/payments` | What's due, pay online (Razorpay Checkout, or a test dialog on the mock gateway), record a payment made to the owner, all invoices with their payments, statement | Real (Phase 2) |
| `/maintenance` | Raise a ticket, log a repair you paid for | Sample, Phase 3 |
| `/hometrust` | Score, history, categories | Sample, Phase 4 |

"Sample" screens are designed and interactive where it makes sense, tagged **Sample data · Phase N**, and read from `src/lib/demo.ts` until their phase is built.

## Structure

```
src/
  app/                 routes (App Router); signed-in screens live under (app)/ behind RequireAuth
    globals.css        Tailwind v4 + shadcn theme tokens (HomeLedger palette, .dark)
    layout.tsx         fonts (Inter, Space Grotesk), theme script, providers
    providers.tsx      React Query + auth
  components/
    ui/                shadcn/ui component sources (see below)
    common.tsx         HomeLedger building blocks made from shadcn parts: Page, PageTitle, Panel, Pill (Badge),
                       Field (Label), Check (Checkbox), Segmented (ToggleGroup), Bar (Progress), Gauge, Avatar, ButtonLink…
    form-select.tsx    shadcn Select that works in plain HTML forms (hidden input under `name`)
    TopBar.tsx         top bar with nav, theme toggle and account menu (DropdownMenu)
    TenantTopBar.tsx   tenant navigation
    AuthForm.tsx       sign in / sign up screen
    ListingCard.tsx    search result card
    LeaseDetails.tsx   lease terms, parties, timeline, notice form
    ScoreBits.tsx      score gauge with category bars
    theme.tsx          light/dark toggle (class `dark` on <html>, saved in localStorage `hl-theme`)
  contracts/           GENERATED copy of server/src/contracts (run scripts/sync-contracts.sh; don't edit)
  lib/
    api.ts             fetch wrapper: access token in memory, silent refresh, X-HomeLedger-App header
    auth.tsx           auth context and RequireAuth
    demo.ts            sample data for later-phase screens
    links.ts           URLs of the other apps
    utils.ts           cn() for class names
components.json        shadcn/ui config (same as admin/)
```

## UI: shadcn/ui

Same setup as [`admin/`](../admin): `components.json` (new-york style, CSS variables, lucide icons), `src/lib/utils.ts`, and the HomeLedger palette mapped onto shadcn's variables in `globals.css` (`--background`, `--card`, `--primary`, `--muted-foreground`, `--accent`…, plus `good`/`warn`/`bad`/`info` tones for badges).

Screens use shadcn components directly: Button, Input, Textarea, Select, Checkbox, RadioGroup, ToggleGroup, Table, Badge, Card, Avatar, Progress, DropdownMenu, Breadcrumb, AlertDialog and others in `src/components/ui/`.

The copies of `button`, `input`, `textarea` and `select` differ from admin's only in size (the redesign's 44px touch targets, 48px for large buttons), and `button` adds `destructive-outline` and `warn` variants. Each changed file notes it on its first line.

To add a component: `ui.shadcn.com` can be blocked from some networks, so fetch the source from `raw.githubusercontent.com/shadcn-ui/ui/main/apps/v4/registry/new-york-v4/ui/<name>.tsx` (or run `npx shadcn add <name>` where it works), save it in `src/components/ui/`, and point its imports at `@/lib/utils` and `@/components/ui/*`.

