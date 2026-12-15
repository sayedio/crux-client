<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/crux-logo-dark.svg">
    <img src="docs/brand/crux-logo.svg" alt="Crux Doctor Tracker" width="220">
  </picture>
</p>

# Crux Doctor Tracker: Web client

Crux Doctor Tracker is my submission for the Doctor Tracker full-stack assessment. This repository is the **web client**, a Next.js 16 app that talks to a separate Express API over REST. The API lives in its own repository (see [Related repositories](#related-repositories)).

## Description

Crux Doctor Tracker is a secure admin portal for managing doctors and the patients they care for: fast search and filters over thousands of records, a many-to-many care roster with full history, and a dashboard that turns the census into decisions. It is designed like hospital signage: Doctors, Patients and the Dashboard each have their own color zone, so people always know where they are. Light and dark themes are both designed, and every screen works from a phone to a wide monitor.

| | |
|---|---|
| Live API | https://crux-api-pro.vercel.app |
| Stack | Next.js 16 (App Router, React 19, React Compiler), TypeScript, Tailwind CSS 4, TanStack Query 5, nuqs, react-hook-form + Zod, Radix, Recharts |
| Tests | 52 unit and component tests (Vitest), 46 end to end and accessibility tests (Playwright + axe) |

### What you can do

- **Sign in** with secure cookie sessions. Every route is protected, and an expired session is refreshed silently.
- **Doctors:** search, filter (specialization, hospital, status, date added, patient count), sort and paginate. Create and edit in a side sheet. Open a doctor to see their roster, add a new patient straight onto it, link an existing patient, or remove a patient with Undo.
- **Patients:** the same list tools plus condition, severity, care status, sex, age, doctor and "no doctor yet" filters. Create, edit and delete. Open a patient to see their care details, their doctors and a history timeline.
- **Dashboard:** a one-sentence census, patient intake over time, severity mix, patients per doctor, doctor workload, conditions, specializations and recent activity. Every chart has a table view, and every number links to the list it counts.
- **Settings:** profile and password, display density, user management (super admin), vocabularies for conditions and specializations, and the activity log.
- **Keyboard:** `Ctrl K` command palette, `/` to search, `g` then `h`, `d`, `p`, `s` to jump, `n` to add, `?` for help.
- **Accessibility:** WCAG 2.2 AA target, verified by automated axe scans of every page in both themes.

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

Open http://localhost:3000 and sign in with a seeded account (see [Credentials](#credentials)).

To run the API locally, follow the setup in the API repository: it needs a MongoDB replica set, then `npm run db:indexes`, `npm run user:super-admin`, `npm run db:seed` and `npm run dev` (port 4000). Add `http://localhost:3000` to its `CORS_ORIGINS` only if you call it from the browser directly. This client never does, because it proxies through its own origin (see Technical decisions).

### Environment variables

`.env.example`:

```bash
# Server-only: where the Next.js server reaches the Express API. Never exposed to the browser.
# Local: http://localhost:4000   Deployed: https://crux-api-pro.vercel.app
API_INTERNAL_URL=http://localhost:4000

# Public
NEXT_PUBLIC_APP_NAME=Crux Doctor Tracker

# Shows "Use admin demo" / "Use viewer demo" buttons on the sign-in page.
# These must be seeded, deliberately public demo accounts. Never the super admin.
NEXT_PUBLIC_DEMO_MODE=false
NEXT_PUBLIC_DEMO_ACCOUNTS=[{"label":"Admin demo","email":"admin@example.com","password":"change-me-too-123456"},{"label":"Viewer demo","email":"viewer@example.com","password":"change-me-as-well-123"}]
```

### Scripts

| Command | What it does |
|---|---|
| `pnpm dev` | Next.js dev server on port 3000 |
| `pnpm build` / `pnpm start` | Production build and server |
| `pnpm typecheck` / `pnpm lint` | `tsc --noEmit` and ESLint |
| `pnpm test` | Unit and component tests (Vitest, jsdom) |
| `pnpm e2e` | Playwright end to end and axe accessibility scans. Set `BASE_URL` to test a running server, otherwise it starts `pnpm dev` |
| `pnpm screenshots` | Regenerates every image in `docs/screenshots` |

The e2e suite signs in with the demo accounts. Override them with `E2E_ADMIN_EMAIL`, `E2E_ADMIN_PASSWORD`, `E2E_VIEWER_EMAIL`, `E2E_VIEWER_PASSWORD`, `E2E_SUPER_ADMIN_EMAIL` and `E2E_SUPER_ADMIN_PASSWORD`.

### Deploying to Vercel

Import the repository, keep the Next.js preset, and set one variable: `API_INTERNAL_URL=https://crux-api-pro.vercel.app`. Because the browser only ever calls the web app's own origin, the API needs no CORS entry for this deployment. Set `NEXT_PUBLIC_DEMO_MODE=true` and `NEXT_PUBLIC_DEMO_ACCOUNTS` if you want the demo buttons on the sign-in page.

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

**Opening a list.** `proxy.ts` checks the access cookie before any page renders. Signed out visitors go to `/login?next=...`. If the access token expired but the marker exists, the proxy bounces through `/session/refresh`, which rotates the tokens and returns to the same URL. The page is a Server Component: it reads the filters from the URL with nuqs, prefetches the list with the user's cookies, and sends the result down as dehydrated TanStack Query state. The first paint already contains the table, and the client takes over without a second request.

**Changing something.** A mutation (create, edit, delete, link, unlink) goes to `/api/v1/...` on the same origin, which Next.js rewrites to the API. The response is the standard envelope. On success the relevant queries are invalidated by key (lists, facets, dashboard panels), so the dashboard and every list stay consistent. Failures map to the form: field errors on the field, a `409 VERSION_CONFLICT` opens a "changed by someone else" dialog, and network errors show a retry state.

### Folder structure

```
src/
  app/            routes: (auth)/login, (portal)/dashboard, doctors, patients, settings, session/refresh
  components/     ui (primitives), data (table, filters), charts, form, feedback, layout
  features/       one folder per domain: api, queries, mutations, views, search params
  lib/            api client, query client, url-state parsers, formatters, security (CSP)
  hooks/          hotkeys, media query, debounced value, chart theme
  shared/         vendored Zod contract and DTO types from the API
  proxy.ts        auth gate and per-request CSP nonce
e2e/              Playwright specs and the screenshot generator
```

### Data model

The client mirrors the API's model. Doctors and patients are many-to-many through assignments, which keep the full history of who cared for whom and when.

```mermaid
erDiagram
  USERS ||--o{ AUDIT_LOGS : performs
  USERS ||--o{ SESSIONS : "signs in with"
  DOCTORS ||--o{ ASSIGNMENTS : has
  PATIENTS ||--o{ ASSIGNMENTS : has
  TAXONOMIES ||--o{ DOCTORS : "specialization"
  TAXONOMIES ||--o{ PATIENTS : "condition"

  USERS { string email string role string status }
  DOCTORS { string code string name string specialization string hospital string status int activePatientCount }
  PATIENTS { string code string name string condition string severity string careStatus date intakeDate }
  ASSIGNMENTS { objectId doctorId objectId patientId date assignedAt date endedAt }
  TAXONOMIES { string type string key string label boolean active }
  AUDIT_LOGS { string action string entityType date createdAt }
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

Captured by `pnpm screenshots` (Playwright) at desktop 1440x900 and mobile 390x844, in light and dark.

### Sign in

| Desktop light | Desktop dark |
|---|---|
| ![Sign in, desktop, light](docs/screenshots/login-desktop-light.png) | ![Sign in, desktop, dark](docs/screenshots/login-desktop-dark.png) |

| Mobile light | Mobile dark |
|---|---|
| <img src="docs/screenshots/login-mobile-light.png" alt="Sign in, mobile, light" width="260"> | <img src="docs/screenshots/login-mobile-dark.png" alt="Sign in, mobile, dark" width="260"> |

### Dashboard

![Dashboard, desktop, light](docs/screenshots/dashboard-desktop-light.png)
![Dashboard, desktop, dark](docs/screenshots/dashboard-desktop-dark.png)

| Mobile light | Mobile dark |
|---|---|
| <img src="docs/screenshots/dashboard-mobile-light.png" alt="Dashboard, mobile, light" width="260"> | <img src="docs/screenshots/dashboard-mobile-dark.png" alt="Dashboard, mobile, dark" width="260"> |

### Doctors

| Desktop light | Desktop dark |
|---|---|
| ![Doctors, desktop, light](docs/screenshots/doctors-desktop-light.png) | ![Doctors, desktop, dark](docs/screenshots/doctors-desktop-dark.png) |

| Mobile light | Mobile dark |
|---|---|
| <img src="docs/screenshots/doctors-mobile-light.png" alt="Doctors, mobile, light" width="260"> | <img src="docs/screenshots/doctors-mobile-dark.png" alt="Doctors, mobile, dark" width="260"> |

### Doctor detail

![Doctor detail, desktop, light](docs/screenshots/doctor-detail-desktop-light.png)
![Doctor detail, desktop, dark](docs/screenshots/doctor-detail-desktop-dark.png)

| Mobile light | Mobile dark |
|---|---|
| <img src="docs/screenshots/doctor-detail-mobile-light.png" alt="Doctor detail, mobile, light" width="260"> | <img src="docs/screenshots/doctor-detail-mobile-dark.png" alt="Doctor detail, mobile, dark" width="260"> |

### Patients, with filters open

| Desktop light | Desktop dark |
|---|---|
| ![Patients, desktop, light](docs/screenshots/patients-desktop-light.png) | ![Patients, desktop, dark](docs/screenshots/patients-desktop-dark.png) |

| Mobile light | Mobile dark |
|---|---|
| <img src="docs/screenshots/patients-mobile-light.png" alt="Patients, mobile, light" width="260"> | <img src="docs/screenshots/patients-mobile-dark.png" alt="Patients, mobile, dark" width="260"> |

### Patient detail

| Desktop light | Desktop dark |
|---|---|
| ![Patient detail, desktop, light](docs/screenshots/patient-detail-desktop-light.png) | ![Patient detail, desktop, dark](docs/screenshots/patient-detail-desktop-dark.png) |

| Mobile light | Mobile dark |
|---|---|
| <img src="docs/screenshots/patient-detail-mobile-light.png" alt="Patient detail, mobile, light" width="260"> | <img src="docs/screenshots/patient-detail-mobile-dark.png" alt="Patient detail, mobile, dark" width="260"> |

### Add patient

| Desktop light | Desktop dark |
|---|---|
| ![Add patient, desktop, light](docs/screenshots/add-patient-desktop-light.png) | ![Add patient, desktop, dark](docs/screenshots/add-patient-desktop-dark.png) |

| Mobile light | Mobile dark |
|---|---|
| <img src="docs/screenshots/add-patient-mobile-light.png" alt="Add patient, mobile, light" width="260"> | <img src="docs/screenshots/add-patient-mobile-dark.png" alt="Add patient, mobile, dark" width="260"> |

## Testing

- **Unit and component (Vitest):** formatters, URL parsers, date ranges, the API envelope parser, password generation, the CSP builder, form error mapping, and the table, ranked bars, segmented bar and severity meter components.
- **End to end (Playwright):** sign in and route protection, viewer versus admin permissions, create, edit and delete for doctors and patients, a simulated version conflict from a second browser session, remove with Undo, add an existing patient, filters surviving reload and Back, keyboard shortcuts and the command palette, and the offline notice.
- **Accessibility (axe):** every page, plus the add-patient sheet in its error state, scanned in light and dark against WCAG 2.2 AA with zero violations.

## Credentials

The portal is for authenticated users only. Three roles exist: `SUPER_ADMIN` (everything, including user management), `ADMIN` (doctors, patients, assignments, vocabularies) and `VIEWER` (read only).

| Role | Email | Password |
|---|---|---|
| Admin | `admin@example.com` | the value of `SEED_DEMO_ADMIN_PASSWORD` the API was seeded with |
| Viewer | `viewer@example.com` | the value of `SEED_DEMO_VIEWER_PASSWORD` the API was seeded with |

The reviewer credentials are included in the submission message. The super admin is never shown in the UI.

## Related repositories

- **API:** the Express 5 + MongoDB service this client calls, with its own README (setup, architecture, endpoints, technical decisions). Deployed at https://crux-api-pro.vercel.app.
