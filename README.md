<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/crux-logo-dark.svg">
    <img src="docs/brand/crux-logo.svg" alt="Crux Doctor Tracker" width="220">
  </picture>
</p>

# Crux Doctor Tracker: Web client

Crux Doctor Tracker is my submission for the Doctor Tracker full-stack assessment. This repository is the **web client**, a Next.js 16 app that talks to a separate Express API over REST. The API lives in its own repository, [sayedio/crux-backend](https://github.com/sayedio/crux-backend) (see [Related repositories](#related-repositories)).

## Description

Crux Doctor Tracker is a secure admin portal for managing doctors and the patients they care for: fast search and filters over thousands of records, a many-to-many care roster with full history, and a dashboard that shows where care is stretched. The interface is calm and clinical on purpose. Doctors are always blue and patients always green, so people know where they are at a glance, and every screen is designed in light and dark, from a phone to a wide monitor.

| | |
|---|---|
| Live API | https://crux-api-pro.vercel.app |
| Stack | Next.js 16 (App Router, React 19, React Compiler), TypeScript, Tailwind CSS 4, TanStack Query 5, nuqs, react-hook-form + Zod, Radix, Recharts |
| Tests | 62 unit and component tests (Vitest), 46 end to end and accessibility tests (Playwright + axe) |

### What you can do

- **Start at the landing page.** `/` explains the product in one screen. Its picture is the product's idea in miniature: doctors along the top, patients along the bottom, a line for every assignment, and one patient with no line because nobody is caring for them yet. It offers "Sign in", or "Open the dashboard" when you already have a session, and it is drawn for phones as well as wide monitors.
- **Try every role in one click.** The sign-in page lists the super admin, admin and viewer demo accounts when demo mode is on. Click one and you are in, no typing.
- **Sign in** with secure cookie sessions. Every portal route is protected, and an expired session is refreshed silently.
- **Dashboard:** four live totals (doctors, patients with a 30 day trend, critical patients, patients without a doctor), patient intake against its average, the severity mix, each doctor's caseload against the average, the patient profile by care status and age, conditions, specializations and recent activity. Pick 7 days, 30 days, 90 days or 12 months. Every chart has a table view, and every number links to the list it counts.
- **Doctors:** search, filter (specialization, hospital, status, date added, patient count), sort and paginate. Create and edit in a side sheet. Open a doctor to see their caseload and roster, add a new patient straight onto it, link an existing patient, or remove a patient with Undo.
- **Patients:** the same list tools plus condition, severity, care status, sex, age, doctor and "no doctor yet" filters. Create, edit and delete. Open a patient to see their care details, their doctors and a history timeline.
- **Settings:** profile and password, theme and table density, user management (super admin), vocabularies for conditions and specializations, and the activity log.
- **Keyboard:** `Ctrl K` command palette, `/` to search, `g` then `h`, `d`, `p`, `s` to jump, `n` to add, `?` for help.
- **Accessibility:** WCAG 2.2 AA target, verified by automated axe scans of every page in both themes. Set in Atkinson Hyperlegible Next, a typeface made for low-vision readers, so a 0 never reads as an O in a patient code.

## Setup guide

Prerequisites: **Node 24.12 or newer** and **pnpm 10**. You also need the API running (locally, or use the deployed one).

```bash
# 1. Install
pnpm install

# 2. Configure
cp .env.example .env
#    API_INTERNAL_URL=http://localhost:4000   (or https://crux-api-pro.vercel.app)

# 3. Run
pnpm dev
```

Open http://localhost:3000 and sign in with a seeded account (see [Credentials](#credentials)), or turn on demo mode and use the one-click buttons.

To run the API locally, follow the setup in the [API repository](https://github.com/sayedio/crux-backend#readme): it needs a MongoDB replica set, then `npm run db:indexes`, `npm run user:super-admin`, `npm run db:seed` and `npm run dev` (port 4000). Add `http://localhost:3000` to its `CORS_ORIGINS` only if you call it from the browser directly. This client never does, because it proxies through its own origin (see Technical decisions).

### Environment variables

`.env.example`:

```bash
# Server-only: where the Next.js server reaches the Express API. Never exposed to the browser.
# Local: http://localhost:4000   Deployed: https://crux-api-pro.vercel.app
API_INTERNAL_URL=http://localhost:4000

# Public
NEXT_PUBLIC_APP_NAME=Crux Doctor Tracker

# Shows one-click "Demo accounts" buttons (super admin, admin, viewer) on the sign-in page.
# NEXT_PUBLIC_* values are bundled into the browser, so anyone can read these credentials.
# That is fine for a seeded assessment deployment and wrong for anything real. Leave this
# false, and the list empty, anywhere that holds real data.
NEXT_PUBLIC_DEMO_MODE=false
NEXT_PUBLIC_DEMO_ACCOUNTS=[{"label":"Super admin","email":"superadmin@example.com","password":"change-me-root-123456"},{"label":"Admin","email":"admin@example.com","password":"change-me-too-123456"},{"label":"Viewer","email":"viewer@example.com","password":"change-me-as-well-123"}]
```

### Scripts

| Command | What it does |
|---|---|
| `pnpm dev` | Next.js dev server on port 3000 |
| `pnpm build` / `pnpm start` | Production build and server |
| `pnpm typecheck` / `pnpm lint` | `tsc --noEmit` and ESLint |
| `pnpm test` | Unit and component tests (Vitest, jsdom) |
| `pnpm e2e` | Playwright end to end and axe accessibility scans. Set `BASE_URL` to test a running server, otherwise it starts `pnpm dev` |
| `pnpm screenshots` | Regenerates the images in `docs/screenshots` |

The e2e suite signs in with the demo accounts. Override them with `E2E_ADMIN_EMAIL`, `E2E_ADMIN_PASSWORD`, `E2E_VIEWER_EMAIL`, `E2E_VIEWER_PASSWORD`, `E2E_SUPER_ADMIN_EMAIL` and `E2E_SUPER_ADMIN_PASSWORD`.

### Deploying to Vercel

Import the repository, keep the Next.js preset, and set one variable: `API_INTERNAL_URL=https://crux-api-pro.vercel.app`. Because the browser only ever calls the web app's own origin, the API needs no CORS entry for this deployment. Also set `NEXT_PUBLIC_DEMO_MODE=true` and `NEXT_PUBLIC_DEMO_ACCOUNTS` (the three seeded accounts) to get the one-click demo buttons on the sign-in page. They are read at build time, so redeploy after changing them.

## System architecture

```mermaid
flowchart LR
  subgraph Browser
    UI["React 19 UI<br/>TanStack Query + nuqs"]
  end
  subgraph Web["Next.js 16 (this repo)"]
    PX["proxy.ts<br/>auth gate, CSP nonce"]
    RSC["Server Components<br/>prefetch + dehydrate"]
    RW["/api/v1/* rewrite<br/>(same-origin proxy)"]
  end
  subgraph API["Express 5 (API repo)"]
    MW["rate limit, CSRF, authenticate,<br/>authorize, validate"]
    MOD["doctors, patients, assignments,<br/>analytics, audit, users"]
  end
  DB[("MongoDB<br/>replica set")]
  UI -- "navigation" --> PX --> RSC
  RSC -- "server fetch, cookies forwarded" --> MW
  UI -- "fetch /api/v1 with CSRF header" --> RW --> MW
  MW --> MOD --> DB
```

### How a request flows

**Sign in.** The form validates with the same Zod schema the API uses (a vendored copy of the shared contract in `src/shared`). It fetches a CSRF token, posts the credentials, and the API answers with three httpOnly cookies (`dt_at` access, `dt_rt` refresh, `dt_csrf`). The client also sets a readable `dt_sess` marker so the proxy can tell "was signed in" from "never signed in".

**Opening a list.** `proxy.ts` checks the access cookie before any page renders. The landing page at `/` is the only public page besides sign in; signed out visitors to any portal route go to `/login?next=...`. If the access token expired but the marker exists, the proxy bounces through `/session/refresh`, which rotates the tokens and returns to the same URL. The page is a Server Component: it reads the filters from the URL with nuqs, prefetches the list with the user's cookies, and sends the result down as dehydrated TanStack Query state. The first paint already contains the table, and the client takes over without a second request.

**Changing something.** A mutation (create, edit, delete, link, unlink) goes to `/api/v1/...` on the same origin, which Next.js rewrites to the API. The response is the standard envelope. On success the relevant queries are invalidated by key (lists, facets, dashboard panels), so the dashboard and every list stay consistent. Failures map to the form: field errors on the field, a `409 VERSION_CONFLICT` opens a "changed by someone else" dialog, and network errors show a retry state.

### Folder structure

```
src/
  app/            routes: / (landing), (auth)/login, (portal)/dashboard, doctors, patients, settings, session/refresh
  components/     ui (primitives), data (table, filters), charts, form, feedback, layout
  features/       one folder per domain: api, queries, mutations, views, search params (plus marketing for the landing page)
  lib/            api client, query client, url-state parsers, formatters, security (CSP)
  hooks/          hotkeys, media query, debounced value, chart theme
  shared/         vendored Zod contract and DTO types from the API
  proxy.ts        auth gate and per-request CSP nonce
e2e/              Playwright specs and the screenshot generator
```

## Technical decisions

### 1. TanStack Query, URL state and server prefetch instead of Redux

There is no global client store. Each kind of state has one owner:

| State | Owner | Why |
|---|---|---|
| Server data (lists, details, analytics) | TanStack Query | Caching, request de-duplication, background refresh and keyed invalidation come built in |
| Filters, sort, page, open sheet | The URL, through nuqs | Every view is a link. Reload, Back, Forward and "share this filtered list" work without extra code |
| Form input | react-hook-form with the shared Zod schema | Uncontrolled inputs avoid re-rendering the whole form on each keystroke |
| Theme, density | next-themes and a small cookie | Needed before first paint, so it cannot live in a store |

Why this beats Redux here: almost everything a Redux store would hold in this app is either a copy of server data (which Query already caches better) or UI state that should survive a reload (which belongs in the URL). Putting filters in the URL also means the dashboard can link straight to a pre-filtered list, for example "285 are critical" opens `/patients?severity=CRITICAL`.

Server Components prefetch with the same query options the client uses, so the dehydrated cache lines up key for key. Pending queries are dehydrated too, which lets slow panels stream in behind a skeleton instead of blocking the page. Hovering a row prefetches its detail query, so opening a record feels instant. The React Compiler memoizes components automatically, and tables only re-render rows whose data changed.

### 2. A same-origin proxy with cookie sessions instead of calling the API from the browser

The browser never talks to the API host. Next.js rewrites `/api/v1/*` to `API_INTERNAL_URL`, so the app and the API look like one origin to the browser.

- **No CORS, no third-party cookies.** The auth cookies are first-party, `httpOnly` and `SameSite`, so they stay out of reach of scripts and survive browsers that block cross-site cookies.
- **No token in JavaScript.** Access and refresh tokens never touch `localStorage`. The CSRF token is the only readable value, and it is useless without the cookies.
- **The server can use the session too.** Server Components forward the cookies on their own fetches, which is what makes prefetching possible. A client-side token would force every first paint to wait for hydration and a second round trip.
- **Defense in depth.** The API still authorizes every call. The proxy gate only decides where to send the browser, so a signed-out visitor never sees a flash of a protected page. A per-request CSP nonce (`script-src` with `strict-dynamic`) blocks injected scripts.

Trade-offs, stated honestly: all browser traffic reaches the API from the web server's IP, so a deployment with many users should raise the API's `RATE_LIMIT_MULTIPLIER`. The refresh cookie is scoped to `/api/v1/auth`, so the proxy cannot read it. That is why a readable `dt_sess` marker exists and why an expired access token takes one redirect through `/session/refresh`.

## Visual evidence

Captured by `pnpm screenshots` (Playwright) at desktop 1440x900 and mobile 390x844. A curated set: each image shows something the others do not.

### Landing page and sign in

![Landing page, desktop, light](docs/screenshots/landing-desktop-light.png)

![Sign in, desktop, light](docs/screenshots/login-desktop-light.png)

### Dashboard

![Dashboard, desktop, light](docs/screenshots/dashboard-desktop-light.png)

![Dashboard, desktop, dark](docs/screenshots/dashboard-desktop-dark.png)

### Doctor and patient pages

![Doctor detail with caseload and roster, desktop, light](docs/screenshots/doctor-detail-desktop-light.png)

![Patient detail with care, doctors and history, desktop, light](docs/screenshots/patient-detail-desktop-light.png)

### Patients list with filters open, and the add-patient sheet

![Patients filtered to high and critical with the care status filter open, desktop, dark](docs/screenshots/patients-desktop-dark.png)

![Add patient sheet, part filled, desktop, light](docs/screenshots/add-patient-desktop-light.png)

### Mobile

| Landing, light | Dashboard, light | Patients with filters, light | Doctor detail, dark |
|---|---|---|---|
| <img src="docs/screenshots/landing-mobile-light.png" alt="Landing page, mobile, light" width="200"> | <img src="docs/screenshots/dashboard-mobile-light.png" alt="Dashboard, mobile, light" width="200"> | <img src="docs/screenshots/patients-mobile-light.png" alt="Patients with the filter sheet open, mobile, light" width="200"> | <img src="docs/screenshots/doctor-detail-mobile-dark.png" alt="Doctor detail, mobile, dark" width="200"> |

## Testing

- **Unit and component (Vitest):** formatters, URL parsers, date ranges, the API envelope parser, password generation, the CSP builder, form error mapping, and the table, ranked bars, segmented bar and severity meter components.
- **End to end (Playwright):** sign in and route protection, viewer versus admin permissions, create, edit and delete for doctors and patients, a simulated version conflict from a second browser session, remove with Undo, add an existing patient, filters surviving reload and Back, keyboard shortcuts and the command palette, and the offline notice.
- **Accessibility (axe):** every page, plus the add-patient sheet in its error state, scanned in light and dark against WCAG 2.2 AA with zero violations.

## Credentials

The portal is for authenticated users only. Three roles exist: `SUPER_ADMIN` (everything, including user management), `ADMIN` (doctors, patients, assignments, vocabularies) and `VIEWER` (read only).

| Role | Email | Password |
|---|---|---|
| Super admin | `superadmin@example.com` | the value of `SEED_SUPER_ADMIN_PASSWORD` the API was seeded with |
| Admin | `admin@example.com` | the value of `SEED_DEMO_ADMIN_PASSWORD` the API was seeded with |
| Viewer | `viewer@example.com` | the value of `SEED_DEMO_VIEWER_PASSWORD` the API was seeded with |

For a reviewer there is nothing to type. On the sign-in page, under "Demo accounts", one button per role signs you straight in. That is only for this assessment deployment: the credentials ship in the browser bundle (`NEXT_PUBLIC_DEMO_ACCOUNTS`), so demo mode must stay off anywhere with real data.

## Related repositories

- **API:** [sayedio/crux-backend](https://github.com/sayedio/crux-backend), the Express 5 + MongoDB service this client calls, with its own README (setup, architecture, data model and ER diagram, endpoints, technical decisions). Deployed at https://crux-api-pro.vercel.app.
