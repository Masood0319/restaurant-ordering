# Saffron Table — Restaurant Ordering & Table Reservation System

A complete restaurant platform built as a single Next.js application: a public
site with menu and online ordering, a live table-reservation book, and two
internal workspaces for staff and administrators.

Written in JavaScript (no TypeScript), App Router, MongoDB/Mongoose, Tailwind CSS.

---

## Contents

1. [Features](#features)
2. [Tech stack](#tech-stack)
3. [Getting started](#getting-started)
4. [Demo accounts](#demo-accounts)
5. [Architecture](#architecture)
6. [Data model](#data-model)
7. [API reference](#api-reference)
8. [Core workflows](#core-workflows)
9. [Business rules & configuration](#business-rules--configuration)
10. [Scripts](#scripts)
11. [Deployment](#deployment)
12. [Design decisions & limitations](#design-decisions--limitations)

---

## Features

### Public website

- **Home** — hero, story, signature dishes, testimonials, opening hours and a
  reservation call to action. Dish and review sections are read from MongoDB.
- **Menu** — server-side search, category filters, price range, vegetarian
  filter, sorting and pagination. Dish cards show availability and ratings.
- **Dish detail** — description, ingredients, allergens/prep time, review list,
  related dishes, and an add-to-cart panel with quantity control.
- **Cart & checkout** — persistent client cart, order type (delivery / pickup /
  dine-in), address, contact, notes, payment method and a **server-priced**
  total (tax, delivery fee, free-delivery threshold).
- **Payments** — cash and pay-at-restaurant are recorded as unpaid and settled
  when the order completes. Online card payments use Stripe Checkout and are
  **verified server-side** before an order is marked paid.
- **Reservations** — three-step wizard backed by live availability, real table
  selection, policy messaging, confirmation summary and self-service
  modification/cancellation from the guest account.
- **About / Contact** — restaurant story, values, opening hours; contact form
  that stores an internal notification (and emails when configured).
- **Auth** — register, login, forgot/reset password, forced password change,
  HTTP-only session cookie.

### Customer workspace

- Overview with spend, active orders and upcoming bookings.
- Order history with status filters, order detail, live timeline, cancel and
  reorder, and review submission for completed dishes.
- Reservations: upcoming and past bookings, modify date/time/party/table, or
  cancel within policy.
- Profile (name, phone, image, delivery address) and notification preferences.
- Notification bell with unread count and live updates.

### Staff workspace

- Service dashboard: incoming queue, kitchen/ready counts, today's bookings and
  a room snapshot.
- Live order queue (oldest first) with one-click status progression and
  cancellation of unconfirmed orders.
- Order detail with kitchen notes, delivery address and printable receipt.
- Reservation book for today onward (read-only by design — approvals belong to
  a manager/administrator).
- Floor plan: live table status board (available / occupied / reserved /
  cleaning).

### Administrator workspace

- Dashboard: revenue, orders, customers, reservations, 30-day revenue area
  chart, order volume, popular dishes, status breakdown and reservation trend.
- Menu manager: create/edit/delete dishes, hide dishes, Cloudinary upload with
  URL fallback, vegetarian/availability/popularity controls.
- Category manager with visibility, ordering and guarded deletion.
- Orders: search by number/customer, status filters, detail, status changes and
  a printable receipt.
- Reservations: filter by status/date, approve, reject, cancel, mark
  complete/no-show, and reassign a table against live availability.
- Tables: capacity/section/status CRUD; tables with history are deactivated
  rather than deleted.
- Customers: searchable directory with lifetime spend and a detail dialog
  showing recent orders and bookings; account deactivation.
- Staff & admin accounts: create, edit role, reset password, deactivate (with
  protection against removing the last administrator).
- Reports: revenue, orders, dish popularity, customer activity, reservations and
  payment methods, with date filters and CSV export.
- Settings: restaurant identity, opening hours per weekday, tax/delivery fees,
  reservation policy, and integration status.

### Cross-cutting

- Role checks in middleware **and** independently on every protected API route.
- Zod validation on all inputs; React Hook Form on client forms.
- Consistent API envelope, rate limiting on auth/ordering/booking endpoints,
  same-origin checks on mutations.
- Loading, empty and error states throughout; graceful degradation when
  Cloudinary, Nodemailer or Stripe are not configured.
- In-app notifications for every order/reservation transition, plus
  Server-Sent Events for live dashboard updates.
- Responsive, accessible UI in the restaurant palette (burgundy, cream, gold,
  charcoal).

---

## Tech stack

| Area | Choice |
| --- | --- |
| Framework | Next.js 16.4 (App Router, Route Handlers) |
| Language | JavaScript (ESM) |
| UI | React 19, Tailwind CSS 3.4, Lucide icons |
| Charts | Recharts |
| Database | MongoDB Atlas + Mongoose 9 |
| Auth | Custom credentials auth — bcryptjs (12 rounds), `jose` HS256 JWT in an HTTP-only cookie |
| Validation | Zod (server), React Hook Form + `@hookform/resolvers` (client) |
| Email | Nodemailer (optional) |
| Images | Cloudinary uploads (optional) with local/URL fallback |
| Payments | Stripe Checkout via REST, verified server-side (optional) |
| Realtime | Authenticated Server-Sent Events + in-process hub |
| Toasts | Sonner |

---

## Getting started

### Requirements

- Node.js 20.9+ (Next.js 16 requirement)
- A MongoDB database — either MongoDB Atlas, a local `mongod`, or the bundled
  in-memory server for development

### 1. Install

```bash
npm install
```

### 2. Configure the environment

```bash
cp .env.example .env.local
```

Fill in at least:

```bash
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/saffron-table
AUTH_SECRET=<48 random bytes, hex>
NEXT_PUBLIC_APP_URL=http://localhost:3000
RESTAURANT_TIMEZONE=America/Los_Angeles
```

Generate a secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Cloudinary, Nodemailer and Stripe variables are optional. When they are absent
the related features are disabled with an explicit message instead of failing —
uploads fall back to pasting an image URL, notifications stay in-app, and online
card payment is hidden while cash/pay-at-restaurant remain available.

### 3. Seed demo data

```bash
npm run seed
```

This **wipes** the restaurant collections (users, menu, tables, orders,
reservations, payments, reviews, notifications, settings) and recreates a
complete demo restaurant. Use it only on a development or demo database.
When the app connects to an empty database, it automatically creates starter
menu categories and dishes. Existing menu data is left untouched; orders still
require a configured MongoDB database.

### 4. Run

```bash
npm run dev          # http://localhost:3000
```

or, with no database installed at all:

```bash
npm run dev:local
```

`dev:local` boots `mongodb-memory-server`, seeds it, and starts Next.js with
`MONGODB_URI` pointing at the in-memory instance. Data resets every time the
script restarts. The first run downloads a MongoDB binary, so it needs network
access and a minute or two.

### 5. Build for production

```bash
npm run build
npm start
```

---

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Administrator | `admin@saffrontable.com` | `Admin@12345` |
| Staff | `staff@saffrontable.com` | `Staff@12345` |
| Customer | `priya@example.com` | `Customer@12345` |
| Customer | `marcus@example.com` | `Customer@12345` |
| Customer | `elena@example.com` | `Customer@12345` |
| Customer | `daniel@example.com` | `Customer@12345` |
| Customer | `sofia@example.com` | `Customer@12345` |

The seeded administrator has `mustChangePassword: true`, so the first sign-in
redirects to `/account/password` and requires a new password before the admin
workspace opens. This demonstrates the staff-onboarding flow; change the value in
`scripts/seed.mjs` if you want an immediately usable demo admin.

Seed content: 8 categories, 22 dishes, 8 tables (42 seats), 7 orders across
pending/ready/preparing/cancelled/completed, 5 reservations (pending, confirmed,
completed) and 5 reviews.

---

## Architecture

```
app/
├─ (public)/                 public site (home, menu, dish, cart, checkout,
│                            reservations, about, contact)
├─ (auth)/                   login, register, forgot password
├─ customer/                 customer workspace (guarded layout)
├─ staff/                    staff workspace (guarded layout)
├─ admin/                    admin workspace (guarded layout)
├─ account/password/         forced / voluntary password change
├─ api/                      route handlers (all server-side)
└─ layout.js, globals.css

components/
├─ admin/                    menu, category, table, staff, customer, report,
│                            settings and reservation managers
├─ customer/                 order timeline/actions, profile & preferences
├─ staff/                    order status panel, table board, relative time
├─ reservations/             booking wizard, modify dialog, cancel button
├─ dashboard/                charts, page header
├─ layout/                   site header/footer, dashboard shell
├─ menu/, cart/, forms/      feature UI
└─ ui/, common/              design-system primitives

lib/
├─ api.js                    envelope, ApiError, route wrapper, Zod parsing,
│                            pagination, same-origin checks
├─ auth.js, jwt.js           session read/write, bcrypt, RBAC helpers
├─ mongodb.js                cached Mongoose connection
├─ pricing.js                server-side totals
├─ orders.js                 order creation, transitions, serialization
├─ reservations.js           availability, atomic slot locking, policy,
│                            reschedule, transitions
├─ dashboard.js              admin/staff/customer aggregations
├─ reports.js                report builders + CSV
├─ settings.js               restaurant settings with public projection
├─ validations/              Zod schemas
└─ mailer.js, notify.js, realtime.js, cloudinary.js, stripe.js, rate-limit.js

models/                      11 Mongoose models (see below)
middleware.js                edge route protection by role
scripts/                     seed, in-memory dev, verification
public/images/               local dish & interior photography
```

### Request flow

1. `middleware.js` redirects unauthenticated users away from `/admin`,
   `/staff`, `/customer` and `/account`, and prevents signing in to a page that
   does not match your role.
2. The matching workspace layout re-reads the session from MongoDB and
   re-checks the role (defence in depth, and it catches revoked sessions).
3. Pages query MongoDB directly on the server. Dynamic pages set
   `export const dynamic = "force-dynamic"` so they never run at build time.
4. Client components call `/api/*`. Every handler wraps itself in `route()`,
   which catches `ApiError`/Zod errors and returns
   `{ ok: true, data }` or `{ ok: false, error: { message, fields } }`.
5. Protected handlers call `requireUser([roles])` — the client is never trusted
   for authorisation.

---

## Data model

| Model | Purpose | Key fields / indexes |
| --- | --- | --- |
| **User** | All accounts (customer, staff, admin) | `email` unique; `role`; `passwordHash` (select:false); `tokenVersion` for revocation; `mustChangePassword`; `preferences`; `address` |
| **Category** | Menu grouping | `name`/`slug` unique; `sortOrder`; `isActive` |
| **MenuItem** | A dish | `category` ref; `price`; `isAvailable`; `isVegetarian`; `ingredients`; `preparationTime`; `popularity`; text index |
| **RestaurantTable** | Physical table | `tableNumber` unique; `capacity`; `section`; `status`; `isActive` |
| **Order** | Customer order | `orderNumber` unique; embedded `items` snapshot (name/price/qty); `subtotal`/`tax`/`deliveryFee`/`totalAmount`; `orderStatus`; `paymentStatus`; `statusHistory` |
| **Reservation** | Table booking | `reservationNumber` unique; `customer`; `table`; `reservationDate` (UTC midnight); `startTime`/`endTime`; `guestCount`; `reservationStatus`; `statusHistory` |
| **ReservationSlot** | One 30-minute seat hold | **unique compound index `{ table, date, time }`** — the double-booking guard |
| **Payment** | Payment record | `order`; `paymentMethod`; `provider`; `paymentStatus`; unique partial index on non-empty `transactionReference` |
| **Review** | Dish review | unique `{ customer, menuItem }`; `rating` 1–5; `isVisible` |
| **Notification** | In-app inbox | `recipient`; `type`; `isRead`; `link` |
| **Setting** | Single restaurant configuration document | `key: "restaurant"`; identity; opening hours ×7; tax/fees; reservation policy |

Money is stored as a plain number rounded to two decimals by `lib/pricing.js`.
Order items store a price **snapshot**, so changing a dish price never rewrites
past orders.

### Reservation slot design

For a 90-minute booking with a 30-minute reset buffer, the platform holds four
30-minute slots per table (`19:00, 19:30, 20:00, 20:30`). Slots are written with
`insertMany(..., { ordered: false })` into a collection with a unique index on
`{ table, date, time }`. A concurrent request for overlapping time fails with a
duplicate-key error, the reservation is rolled back, and the guest receives a
409 with a clear message. This makes double-booking impossible even under
concurrent requests, without relying on a read-then-write check.

---

## API reference

All endpoints return `{ ok, data }` or `{ ok, error }`. Mutations require a
same-origin request. `*` = authenticated; role lists are enforced server-side.

### Auth

| Method | Route | Access | Notes |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | public | Creates a customer, sets the session cookie |
| POST | `/api/auth/login` | public | Rate-limited; returns `user` + `redirectTo` |
| POST | `/api/auth/logout` | * | Clears the cookie |
| GET | `/api/auth/me` | public | `{ user, authenticated }` |
| POST | `/api/auth/change-password` | * | Bumps `tokenVersion` (other sessions signed out) |
| POST | `/api/auth/forgot-password` | public | Emails a single-use reset link when email is configured |
| POST | `/api/auth/reset-password` | public | Token hash + expiry |
| PATCH | `/api/auth/profile` | * | Name, phone, image, address, preferences |

### Menu & catalogue

| Method | Route | Access | Notes |
| --- | --- | --- | --- |
| GET | `/api/menu` | public | `q, category, minPrice, maxPrice, vegetarian, available, sort, page` |
| POST | `/api/menu` | admin | Create dish |
| GET | `/api/menu/:id` | public | Detail + reviews + `canReview` |
| PUT | `/api/menu/:id` | admin | Update (partial), including `isAvailable` |
| DELETE | `/api/menu/:id` | admin | Deletes dish and its reviews |
| GET | `/api/categories` | public | `includeInactive=true` requires admin |
| POST | `/api/categories` | admin | |
| PUT/DELETE | `/api/categories/:id` | admin | Delete blocked while dishes reference it |

### Orders

| Method | Route | Access | Notes |
| --- | --- | --- | --- |
| GET | `/api/orders` | * | Customers see only their own; `status, q, from, to, page` |
| POST | `/api/orders` | customer | Prices recomputed from the DB; rate-limited |
| GET | `/api/orders/:id` | * | Owner or staff/admin; returns permission flags |
| PATCH | `/api/orders/:id` | * | Status change with transition validation |

### Reservations

| Method | Route | Access | Notes |
| --- | --- | --- | --- |
| GET | `/api/reservations/availability` | public | `date, guests, time?` — slot times + table availability |
| GET | `/api/reservations` | * | Customers scoped to themselves; `status, date, from, to, upcoming` |
| POST | `/api/reservations` | customer | Atomic slot claim; rate-limited |
| GET | `/api/reservations/:id` | * | Owner or staff/admin |
| PATCH | `/api/reservations/:id` | customer/admin | `action` = modify / approve / reject / cancel / complete / no-show |
| DELETE | `/api/reservations/:id` | customer/admin | Cancel and release slots |

### Operations & admin

| Method | Route | Access | Notes |
| --- | --- | --- | --- |
| GET | `/api/tables` | public (active only) | Staff/admin see inactive tables too |
| POST | `/api/tables` | admin | |
| PATCH | `/api/tables/:id` | staff (status only), admin | Broadcasts status |
| PUT/DELETE | `/api/tables/:id` | admin | DELETE blocks active bookings; deactivates when history exists |
| GET/POST | `/api/users` | admin | `role, q, page`; creates staff/customer/admin |
| GET/PATCH | `/api/users/:id` | admin | Detail with orders/reservations; role, active, password reset |
| GET/PATCH | `/api/settings` | GET public (public projection) / PUT admin | Opening hours validation |
| GET | `/api/notifications` | * | Unread count + recent items |
| PATCH | `/api/notifications/:id` | * | Mark read |
| POST | `/api/reviews` | customer | One review per dish per customer |
| GET | `/api/dashboard/admin` | admin | KPIs + series (`days`) |
| GET | `/api/dashboard/staff` | staff/admin | Queue, bookings, tables |
| GET | `/api/dashboard/customer` | customer | Personal aggregates |
| GET | `/api/reports` | admin | `type` + `from`/`to` |
| GET | `/api/reports/export` | admin | CSV download |
| POST | `/api/payments/checkout` | customer | Stripe Checkout session |
| POST | `/api/payments/verify` | customer | Server-side Stripe verification |
| POST | `/api/upload` | admin | Cloudinary image upload |
| POST | `/api/contact` | public | Stores a message for the team |
| GET | `/api/realtime/stream` | * | Authenticated SSE stream |

---

## Core workflows

### Order lifecycle

```
pending ──▶ confirmed ──▶ preparing ──▶ ready ──┬─▶ out_for_delivery ──▶ completed
   │             │             │           │     └─▶ completed
   └─────────────┴─────────────┴───────────┴────────▶ cancelled
```

- Transitions are declared in one map in `lib/orders.js` and validated on every
  update; illegal jumps are rejected with a 422.
- Customers may cancel only while `pending` or `confirmed` and only their own
  order. Staff may cancel only `pending` orders. Administrators can cancel until
  the order is terminal.
- Completing a cash or pay-at-restaurant order marks the payment paid and
  timestamps the `Payment` record.
- Every transition appends to `statusHistory`, creates a customer notification
  (email when configured), and broadcasts to `ops` and the customer's channel.

### Checkout pricing

1. The client posts dish ids and quantities only.
2. The server loads those dishes, rejects missing/unavailable ones, and builds
   the line items from database prices.
3. `calculateTotals` computes subtotal, tax, delivery fee (waived above the
   configured threshold for delivery) and total.
4. The order and its `Payment` document are created atomically enough to retry
   on the unlikely `orderNumber` collision.

### Reservation lifecycle

```
pending ──▶ confirmed ──▶ completed
   │            ├────────▶ no-show
   └────────────┴────────▶ cancelled / rejected
```

1. The wizard requests availability for a date and party size.
2. Availability computes candidate start times from opening hours, the booking
   duration and closing time, removes past/same-day slots inside the minimum
   notice window, then filters tables by capacity and free 30-minute slots.
3. On submit the server re-validates every rule (opening hours, past date,
   advance window, party size, 30-minute alignment, capacity), then claims the
   slots. A duplicate-key error becomes `409 Those seats were booked moments
   ago`.
4. Admin approval/rejection notifies the guest. Cancellation or rejection
   releases the slots immediately.
5. Guest modifications move the slot holds: the new window is claimed first, and
   if it fails the original window is re-claimed so the booking never becomes
   unheld.

### Authentication & roles

- Passwords: bcrypt, 12 rounds.
- Session: signed HS256 JWT (`jose`) in an HTTP-only, SameSite=Lax cookie.
- Every authenticated request re-reads the user from MongoDB, so role changes,
  deactivations and password resets (via `tokenVersion`) take effect at once.
- `middleware.js` handles page-level redirects; route handlers independently
  call `requireUser([...roles])`.
- Forced password change: a `mustChangePassword` account is redirected to
  `/account/password` from every workspace.

### Realtime

`GET /api/realtime/stream` returns an authenticated `text/event-stream`.
Server code broadcasts to the `ops` channel (staff/admin) or `user:<id>` after
order, reservation, table and menu changes. The dashboard bell and lists refresh
on these events. The hub is in-process, which is correct for a single Node
instance; multi-instance deployments need a shared pub/sub layer (see
limitations).

### Notifications & email

`createNotification` writes to the in-app inbox and optionally sends email
through Nodemailer. Without SMTP credentials the in-app notification is still
created; nothing throws. `notifyOperations` fans events out to staff and admins.

---

## Business rules & configuration

Everything below is editable in **Admin → Settings** (stored in MongoDB):

| Setting | Default | Effect |
| --- | --- | --- |
| Opening hours | 11:30–22:00 (varies) | Public display + reservation slot generation |
| Tax rate | 8.5% | Added to every order |
| Delivery fee | 4.50 | Applied to delivery orders under the threshold |
| Free delivery over | 40.00 | Waives the delivery fee |
| Reservation duration | 90 min | Seats held per booking |
| Reset buffer | 30 min | Extra held slots between bookings |
| Minimum notice | 2 h | Same-day booking cut-off |
| Booking horizon | 60 days | Latest bookable date |
| Max online party | 12 | Larger parties are asked to call |
| Cancellation window | 3 h | Guest self-service cancellation limit |

Other rules:

- Reservations start on the hour or half hour.
- Reservations must finish before closing time.
- Past dates are rejected; the "today" comparison uses `RESTAURANT_TIMEZONE`.
- Table capacity must cover the party.
- Cancelled orders are excluded from revenue; cancelled/rejected reservations
  release their slots.
- At least one active administrator must always remain.

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Next.js development server |
| `npm run dev:local` | In-memory MongoDB + seed + dev server (no database needed) |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run seed` | Reset and seed the demo restaurant |
| `npm run verify` | Print collection counts and verify the double-booking index |

---

## Deployment

### MongoDB Atlas

1. Create a free cluster and a database user.
2. Add your host's IP (or `0.0.0.0/0` for a demo) to the network access list.
3. Copy the connection string into `MONGODB_URI`.

### Vercel (or any Node host)

1. Push the repository and import it into Vercel.
2. Add environment variables: `MONGODB_URI`, `AUTH_SECRET`,
   `NEXT_PUBLIC_APP_URL` (your production origin), `RESTAURANT_TIMEZONE`, and
   any optional integration keys.
3. Build command `npm run build`, output handled by the Next.js preset.
4. On first menu or home page load, an empty menu is populated with starter
   dishes. The full demo seed (`npm run seed`) also creates demo accounts and
   sample orders, but it wipes existing data; only run it against a disposable
   database.

Notes:

- The app uses Node runtime route handlers and a persistent MongoDB connection;
  serverless cold starts are handled by the connection cache in
  `lib/mongodb.js`.
- `NEXT_PUBLIC_APP_URL` must match the deployed origin so Stripe redirects and
  canonical links are correct.
- SSE works on a single long-lived instance. On a serverless platform with
  multiple isolated instances, live push may miss events from other instances;
  the pages remain correct because every read hits the database.

---

## Design decisions & limitations

- **Custom auth instead of NextAuth.** A semester project needs the credential
  flow to be visible and auditable. The trade-off is that the team owns session
  rotation, reset tokens and rate limiting — all implemented here.
- **SSE instead of Socket.IO.** No custom server is required, so the app deploys
  to standard Next.js hosting. The in-process hub is intentionally simple and
  documented as single-instance.
- **Slot documents instead of overlap queries.** The unique index makes
  concurrency safety a database guarantee rather than application hope.
- **Payments are never simulated.** Without `STRIPE_SECRET_KEY` the online
  option is unavailable (503 from the API, hidden in the UI). Cash and
  pay-at-restaurant are real, server-recorded methods.
- **Optional integrations degrade, they do not crash.** Cloudinary, Nodemailer
  and Stripe are each detected at request time.
- **Seed data is demo data.** Delete or replace it for real use. The seed
  script clears collections by design.
- **Email deliverability** depends entirely on the SMTP account configured;
  nothing is queued or retried beyond a logged failure.
- **No image optimisation for remote URLs** in the menu manager (remote images
  are rendered unoptimised to avoid requiring a remote-pattern allowlist).
- **Reports cap at 2,000 rows** per export to keep responses bounded.
- **Not implemented:** multi-language content, loyalty points, push
  notifications, and a dedicated audit log. Orders, reservations and payments
  retain their own status histories instead.

---

## License

Coursework project — free to use and adapt for learning.
