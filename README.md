# DEEP ELEVATE 2026 — Invitation & RSVP

The invitation and RSVP website for **DEEP ELEVATE 2026**, hosted by DEEP Trust
(Disease Eradication through Education and Prevention Trust).

- **Event:** Saturday, 19 December 2026, 6:00 pm onwards (IST)
- **Venue:** Hotel Daspalla, Hyderabad
- **RSVP contact:** Phani · +91 8169161478

Guests open one mobile-first page, usually from a WhatsApp link, and RSVP without
signing in. Responses are stored privately in Supabase Postgres.

**Stack:** Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Supabase Postgres · Vitest

---

## Contents

1. [Project structure](#project-structure)
2. [Editing event details](#editing-event-details)
3. [Local setup](#local-setup)
4. [Supabase setup and migration](#supabase-setup-and-migration)
5. [Environment variables](#environment-variables)
6. [Deploying to Vercel from GitHub](#deploying-to-vercel-from-github)
7. [Viewing and exporting RSVPs](#viewing-and-exporting-rsvps)
8. [How security works](#how-security-works)
9. [Checks and tests](#checks-and-tests)
10. [Before launch](#before-launch)

---

## Project structure

```
src/
  config/event.ts            ← every event detail lives here (single source of truth)
  app/
    page.tsx                 ← the invitation page (all sections)
    layout.tsx               ← fonts, page title, description, Open Graph metadata
    api/rsvp/route.ts        ← POST endpoint for the RSVP form (server-side only)
    opengraph-image.tsx      ← generated WhatsApp/social preview image (1200×630)
    twitter-image.tsx
    icon.tsx, apple-icon.tsx, favicon.ico, manifest.ts
  components/
    RsvpForm.tsx             ← client-side form: validation, states, confirmation
    Wordmark.tsx             ← DEEP Trust logo or text wordmark
  lib/
    rsvp/validation.ts       ← shared validation and normalisation (client + server)
    rsvp/submit.ts           ← submission logic (honeypot, rate limit, insert, errors)
    rsvp/messages.ts         ← all user-facing RSVP messages
    supabase/rsvp-store.ts   ← server-only Supabase access (service-role key)
supabase/migrations/         ← versioned SQL migrations
tests/                       ← Vitest tests
```

## Editing event details

All event details are in **`src/config/event.ts`**. Change them there and they
update everywhere: the page, the sharing metadata, the preview image and the
RSVP messages.

Details that have **not been confirmed yet** are `null` and stay hidden until
they are filled in:

| Setting | Effect when set |
| --- | --- |
| `venue.mapsPinUrl` | "Get directions" opens this verified pin instead of a Google Maps search for "Hotel Daspalla Hyderabad". |
| `venue.address`, `venue.hall` | Shown under the venue name. |
| `time.finishDisplay` | Time shows as "6:00 pm – {finish} IST". |
| `rsvp.deadlineDisplay` | Shows "Kindly respond by …" under the event details. |
| `organisation.logo.src` | Shows the official logo instead of the text wordmark. |

**Adding the official logo:** put the file in `public/brand/`, for example
`public/brand/deep-trust-logo.png`. Then set `logo.src: "/brand/deep-trust-logo.png"`
and set `width` and `height` to the image's proportions.

**Attendance limit:** there is no limit by default. Set `RSVP_MAX_TOTAL_GUESTS`
to stop accepting RSVPs once that many guests are confirmed. The check runs
atomically in the database. `rsvp.maxGuestsPerRsvp` (default 20) caps the size
of a single party; larger groups are asked to contact Phani.

## Local setup

Requirements: Node.js 20.9 or later, and npm.

```bash
npm install
cp .env.example .env.local   # then fill in real values (see below)
npm run dev                  # http://localhost:3000
```

The page works without database credentials, but submitting the form then shows
the "couldn't save your RSVP" message.

## Supabase setup and migration

1. Create a Supabase project, or use the existing one. An Asia region such as
   `ap-south-1` (Mumbai) keeps the site fast for guests in India.
2. Apply the migration in `supabase/migrations/20261208000000_create_rsvps.sql`
   using **one** of these methods:

   **Option A: SQL editor (simplest).**
   In the Supabase dashboard, open **SQL Editor → New query**. Paste the whole
   contents of the migration file and click **Run**. You should see "Success. No rows returned".

   **Option B: Supabase CLI.**
   ```bash
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push
   ```

   The migration is safe to run more than once.

3. Check that it worked. In **Table Editor** you should see `rsvps` and
   `rsvp_rate_limits`, both marked as RLS enabled.

The migration creates:

- **`rsvps`:** `id`, `event_slug` (default `elevate-2026`), `full_name`, `email`,
  `phone` (E.164), `guest_count`, `consent_given`, `consent_recorded_at`,
  `created_at` and `updated_at`. It enforces not-null and length/format
  constraints, a case-insensitive unique index on email per event, an index for
  listing by event and date, and an `updated_at` trigger.
- **`create_rsvp(...)`:** an atomic insert that returns `created`, `duplicate` or
  `capacity` and never returns guest details.
- **`rsvp_rate_limits`** and **`rsvp_rate_limit_hit(...)`:** a rate limiter stored
  in the database, so it works across serverless instances.
- **Row Level Security** on both tables with **no policies**. All privileges are
  revoked from the `anon` and `authenticated` roles, and only `service_role` can
  use the tables and functions.

## Environment variables

| Variable | Required | Where it is used |
| --- | --- | --- |
| `SUPABASE_URL` | Yes | Server only. Project URL from **Project Settings → API**. Falls back to `NEXT_PUBLIC_SUPABASE_URL` if only that is set. |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes* | **Server only. Never add a `NEXT_PUBLIC_` prefix.** The `service_role` key from **Project Settings → API**. |
| `SUPABASE_SECRET_KEY` | Yes* | Alternative to the variable above: a new-style `sb_secret_…` key. |
| `NEXT_PUBLIC_SITE_URL` | Recommended | The production URL, e.g. `https://elevate.example.org`. Used for absolute sharing and image URLs. On Vercel it defaults to the project's production domain. |
| `RATE_LIMIT_SECRET` | Recommended | A long random string used to hash IP addresses for rate limiting. Generate one with `openssl rand -hex 32`. |
| `RSVP_RATE_LIMIT_MAX` | No | Submissions allowed per IP address per window. Default `10`. |
| `RSVP_RATE_LIMIT_WINDOW_SECONDS` | No | Length of the rate-limit window in seconds. Default `600`. |
| `RSVP_MAX_TOTAL_GUESTS` | No | Optional overall attendance limit. |
| `BREVO_API_KEY` | For email | Server only. Brevo API key (Settings → SMTP & API). Used in preference to Resend. |
| `RESEND_API_KEY` | For email | Server only. Alternative: a Resend API key. Without either key, no confirmation emails are sent. |
| `RSVP_EMAIL_FROM` | For email | Sender, e.g. `DEEP Trust <events@deepindia.org>`. The domain must be authenticated with the provider. |
| `RSVP_EMAIL_REPLY_TO` | No | Address that guest replies go to. |
| `GOOGLE_SHEETS_WEBHOOK_URL` | No | Server only. Apps Script web app URL; each new RSVP is appended to the sheet. |
| `GOOGLE_SHEETS_WEBHOOK_SECRET` | No | Server only. Shared secret; must match `SECRET` in `Code.gs`. |

\* Set either `SUPABASE_SERVICE_ROLE_KEY` or `SUPABASE_SECRET_KEY`.

The site **does not use** the anon or publishable key, or any of the `POSTGRES_*`
variables. If the Vercel–Supabase integration adds them, they can stay, but
nothing in the browser talks to Supabase.

## Confirmation emails

After a guest's RSVP is saved, the site can email them a confirmation with the date,
time, venue, a directions link and Phani's contact details. It stays switched off
until a provider is configured.

**Brevo (recommended for deepindia.org).** The domain is already authenticated in
Brevo (DKIM records `brevo1._domainkey` / `brevo2._domainkey` and a DMARC record
exist), so no DNS changes are needed:

1. In Brevo, open **Settings → SMTP & API → API keys** and generate a key.
2. Check **Senders, Domains & Dedicated IPs → Domains** shows `deepindia.org` as authenticated.
3. In Vercel → Project → Settings → Environment Variables (Production), add
   `BREVO_API_KEY` and `RSVP_EMAIL_FROM` (e.g. `DEEP Trust <events@deepindia.org>`),
   optionally `RSVP_EMAIL_REPLY_TO`, then redeploy.

**Resend (alternative).** Add the domain in Resend, publish the DNS records it shows,
create an API key and set `RESEND_API_KEY` instead of `BREVO_API_KEY`.

The guest only sees "A confirmation email is on its way" when the provider accepted
the email. If sending fails, the RSVP is still saved and the guest still sees the
normal success message; the server logs only `email_failed` with a status code,
never the address.

## Deploying to Vercel from GitHub

1. Push this repository to GitHub (`phani-gitmax/rvsp`).
2. In Vercel, click **Add New… → Project**, import the repository, and keep the
   defaults: framework **Next.js**, build command `next build`.
3. Under **Settings → Environment Variables**, add `SUPABASE_URL`,
   `SUPABASE_SERVICE_ROLE_KEY` (or `SUPABASE_SECRET_KEY`), `RATE_LIMIT_SECRET` and
   `NEXT_PUBLIC_SITE_URL` for **Production**, and for Preview if you want working
   previews.
   - If you connect the **Supabase integration** in Vercel, it adds
     `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` automatically.
4. Click **Deploy**. Every later push to `main` deploys to production
   automatically.
5. Add a custom domain under **Settings → Domains** if needed. Update
   `NEXT_PUBLIC_SITE_URL` to match, then redeploy, because `NEXT_PUBLIC_` values
   are fixed at build time.
6. Check the WhatsApp preview: send the production link to yourself on WhatsApp.
   WhatsApp caches previews, so if you change the image, test with a new URL such as
   `https://…/?v=2`.

## Viewing and exporting RSVPs

RSVPs are deliberately **not** visible anywhere on the website: there is no guest
list or admin page. Organisers view them in the Supabase dashboard, which
requires a Supabase login with access to the project.

**View:** go to **Supabase dashboard → Table Editor → `rsvps`**. Sort by
`created_at` to see the latest responses.

**Export to CSV (spreadsheet):**

- *Quick:* in Table Editor, open `rsvps` and use the **Export → Export to CSV**
  option in the toolbar.
- *Tailored:* in the **SQL Editor**, run the query below. Then use **Export → Download CSV**
  on the results.

  ```sql
  select
    created_at at time zone 'Asia/Kolkata' as submitted_ist,
    full_name,
    email,
    phone,
    guest_count,
    consent_recorded_at at time zone 'Asia/Kolkata' as consent_ist
  from public.rsvps
  where event_slug = 'elevate-2026'
  order by created_at;
  ```

- *Totals:*
  ```sql
  select count(*) as rsvps, sum(guest_count) as total_guests
  from public.rsvps where event_slug = 'elevate-2026';
  ```

**Live Google Sheet (optional):** each new RSVP can be copied into a Google
Sheet automatically.

1. Create a Google Sheet (e.g. "DEEP Elevate 2026 RSVPs") and keep it private.
2. Open **Extensions → Apps Script**, replace the code with
   [`integrations/google-sheets/Code.gs`](integrations/google-sheets/Code.gs), and set `SECRET`.
3. Run `setup` once from the editor and allow the permissions it asks for.
4. **Deploy → New deployment → Web app**: *Execute as* **Me**, *Who has access* **Anyone**.
   Copy the web app URL.
5. In Vercel, set `GOOGLE_SHEETS_WEBHOOK_URL` (the URL) and `GOOGLE_SHEETS_WEBHOOK_SECRET`
   (the same secret), then redeploy.

The sheet is a copy: edits there do not change the database, and changes made in
Supabase are not pushed back. RSVPs saved before the sheet was connected can be
added by pasting a CSV export from Supabase. The web app only appends rows when the
secret matches; anyone with the sheet itself can see guest details, so share it carefully.

**Changing an RSVP** (when a guest contacts Phani): edit the row in Table
Editor; `updated_at` updates automatically. To let someone re-submit, delete
their row.

**Handle exports with care:**

- Only invite people who need access to the Supabase project, under
  **Organization → Members**, and give them the lowest suitable role.
- Turn on two-factor authentication for every dashboard account.
- Store downloaded CSVs somewhere private. Do not share them in group chats.
  Delete them when they are no longer needed.
- Never share the service-role key or the database password. If one has been
  exposed, rotate it under **Project Settings → API** or **Database**, then update
  Vercel.

## How security works

- The form posts to `POST /api/rsvp`, a Next.js route handler that runs only on
  the server. The browser never receives a Supabase key.
- All input is validated again on the server, using the same rules as the form.
  Names are trimmed with spaces collapsed, emails are lower-cased, and phone
  numbers are normalised to E.164 (for example `+918169161478`). Length limits
  apply in both the app and the database.
- `consent_recorded_at` is set by the server when the RSVP is submitted.
- Duplicate emails, checked case-insensitively, get a fixed message asking the
  guest to contact Phani. Existing RSVPs are never revealed or overwritten.
- A hidden honeypot field catches simple bots. They get a fake success and
  nothing is stored.
- Rate limiting is stored in Postgres, so it holds across serverless instances.
  It is keyed by an HMAC of the client IP; raw IPs are never stored.
- Error responses are generic. Logs contain error codes only, never names,
  emails or phone numbers. Guest details never appear in URLs or analytics. No
  analytics is installed.
- The page sets security headers (nosniff, frame denial, referrer policy, HSTS).
  It is marked `noindex` so it stays out of search results; WhatsApp link
  previews still work.

## Checks and tests

```bash
npm run lint        # ESLint
npm run typecheck   # Next.js route types + TypeScript
npm test            # Vitest: validation, messages, submission logic, API route
npm run build       # production build
npm run check       # all of the above
```

The tests cover:

- server-side validation and normalisation
- successful submissions
- duplicate handling
- the optional capacity limit
- database and rate-limiter failures, including safe messages and logs
- the honeypot
- malformed, oversized and non-JSON requests
- singular and plural confirmation wording

## Before launch

- [ ] Run the migration in the Supabase project (see above).
- [ ] Set the environment variables in Vercel and deploy.
- [ ] Set `NEXT_PUBLIC_SITE_URL` to the final domain and redeploy.
- [ ] Submit a test RSVP on the live site, confirm the row appears in Supabase,
      then delete it.
- [ ] Send the link to yourself on WhatsApp and check the preview.
- [ ] Optional: add the official logo, a verified Maps pin, an RSVP deadline and
      a finish time in `src/config/event.ts`.
