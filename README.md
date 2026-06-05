# Cadence — Appointment Reminder System

A small but complete appointment booking tool. A receptionist books an appointment
(customer name, phone, time); it's saved to a database; the customer gets an automatic
**SMS confirmation**; and a live dashboard lists every appointment. As a bonus, any
appointment starting **within the next hour** automatically receives a **reminder SMS**.

Built as a take-home assignment for an AI Automation Developer role.

---

## Tech stack

| Layer        | Choice                                     |
| ------------ | ------------------------------------------ |
| Frontend+API | Next.js 16 (App Router, React, TypeScript) |
| Database     | Supabase (hosted Postgres)                 |
| Messaging    | Twilio (SMS)                               |
| Validation   | zod                                        |
| Styling      | Tailwind CSS v4                            |

**Why one Next.js app?** The form, the API, the database access, and the Twilio calls live
in a single codebase. All secrets stay server-side (API routes / server modules) and are
never shipped to the browser.

---

## How it works

```
Booking form ──POST──► /api/appointments ──► validate (zod)
                                          ──► save to Supabase
                                          ──► send confirmation SMS (Twilio)
Dashboard    ──GET───► /api/appointments ──► live list from Supabase

Reminders:   runReminderSweep()  ◄── dashboard "Run reminders now" button
                                 ◄── 60s background auto-sweep (while page open)
                                 ◄── GET /api/cron/reminders (Vercel Cron)
             └─► finds appts due within 1h, not yet reminded → sends reminder → flags it
```

Two boolean columns, `confirmation_sent` and `reminder_sent`, make every send
**idempotent** — a message is flagged only after a successful send, so nothing is ever
sent twice.

---

## Project structure

```
app/
  page.tsx                     # Form + live dashboard (client)
  actions.ts                   # Server action used by the reminder button/auto-sweep
  api/appointments/route.ts    # POST create (+ confirmation SMS), GET list
  api/cron/reminders/route.ts  # GET reminder sweep (protected by CRON_SECRET)
components/
  AppointmentForm.tsx          # Booking form + client-side validation
  AppointmentList.tsx          # Appointments ledger + status badges
lib/
  supabase.ts                  # Server-only Supabase client (service-role key)
  twilio.ts                    # sendSms() — the one real-send call site + message text
  validation.ts                # zod schema (server-side validation)
  appointments.ts              # DB helpers (create, list, due-reminders, mark flags)
  reminders.ts                 # runReminderSweep() — shared reminder core
  format.ts                    # Time formatting + status-badge logic
  types.ts                     # Shared Appointment type
supabase/schema.sql            # appointments table + index
```

---

## Setup

### Prerequisites
- Node.js 18.18+ (or 20+)
- A free Supabase project
- A free Twilio trial account

### 1. Install
```bash
npm install
```

### 2. Create a Supabase project
1. Sign up / log in at **https://supabase.com**.
2. Click **New project**. Pick an organization, give it a **name**, click **Generate a
   password** for the database (save it somewhere — Supabase requires one), and choose the
   **region** closest to you.
3. Click **Create new project** and wait ~1–2 minutes for it to provision.
4. You'll grab this project's URL and API keys in step 5.

### 3. Create the database table
In the Supabase dashboard → **SQL Editor** → **New query**, paste the contents of
[`supabase/schema.sql`](supabase/schema.sql) and click **Run**. If prompted, choose
**"Run and enable RLS"** — the app only ever reaches the database through the server using
the service-role key, which bypasses Row Level Security, so this keeps the public anon key
locked out. Verify the new `appointments` table appears under **Table Editor**.

### 4. Create a Twilio account
1. Sign up / log in at **https://www.twilio.com/try-twilio** (the free trial is enough).
2. Complete phone/email verification and the onboarding questions.
3. **Get a trial phone number:** Console → **Phone Numbers → Manage → Buy a number**, tick
   the **SMS** capability, and get a free trial number. This becomes `TWILIO_FROM_NUMBER`
   (E.164, e.g. `+1XXXXXXXXXX`). Your **Account SID** and **Auth Token** are on the Console
   home page under **Account Info**.
4. **Verify your test recipient:** trial accounts can only text **verified** numbers. Go to
   **Phone Numbers → Manage → Verified Caller IDs → Add a new Caller ID**, enter the phone
   that will *receive* the SMS, and confirm the code Twilio sends. (See the trial
   limitations note further below.)

### 5. Environment variables
Copy the template and fill in the values from the two accounts above:
```bash
cp .env.local.example .env.local
```

| Variable                        | Where to find it                                   |
| ------------------------------- | -------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`      | Supabase → Project Settings → API → Project URL    |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API → anon public    |
| `SUPABASE_SERVICE_ROLE_KEY`     | Supabase → Project Settings → API → service_role   |
| `TWILIO_ACCOUNT_SID`            | Twilio Console → Account Info                       |
| `TWILIO_AUTH_TOKEN`             | Twilio Console → Account Info                       |
| `TWILIO_FROM_NUMBER`            | Twilio → Phone Numbers → Active numbers (E.164)     |
| `CRON_SECRET`                   | Any random string (protects the cron route)        |

`.env.local` is gitignored — never commit real keys. (Tip: if Twilio vars are left blank,
the app still runs and *simulates* the SMS by logging it — see below.)

### 6. Run
```bash
npm run dev
```
Open http://localhost:3000. Restart the dev server after changing `.env.local`.

---

## Demo script

1. Book an appointment with a **Twilio-verified** phone number and a time a few minutes out.
2. The customer receives a **confirmation SMS**; the row appears in the dashboard with a
   **Confirmed** badge. Refresh the page — it persists (it's in the database).
3. Because the appointment is within the hour, the **background auto-sweep** (or the
   **"Run reminders now"** button) sends a **reminder SMS**, and the badge becomes
   **Reminded**.
4. Trigger reminders again — nothing is re-sent (idempotent).

---

## Messaging: real vs. simulated

The one place a real message is sent is `sendSms()` in [`lib/twilio.ts`](lib/twilio.ts).
If Twilio env vars are absent, it **simulates** the send by logging the exact recipient and
body (`[SMS:SIMULATED]`) instead of crashing — so the app runs end-to-end even without
credentials, and the real-send call site is obvious.

### Twilio trial limitations (important)
- Trial accounts can only send to **verified** numbers (Twilio Console → Verified Caller IDs).
- Message bodies carry a trial prefix.
- Delivery of SMS to some regions (e.g. India / +91) from a US trial number can be
  restricted by local carrier regulation (DLT). Twilio may accept the message
  (`[SMS:SENT]`) even if the carrier filters it — this is a Twilio/region limitation, not an
  app bug.

---

## Deploying to Vercel (optional)

1. Push to GitHub and import the repo in Vercel.
2. Add all the env vars from `.env.local` in the Vercel project settings.
3. [`vercel.json`](vercel.json) already defines a cron that hits `/api/cron/reminders` every
   15 minutes. When `CRON_SECRET` is set, Vercel Cron automatically sends
   `Authorization: Bearer <CRON_SECRET>`, which the route verifies — so the reminder sweep
   runs server-side without the dashboard being open.

---

## Scripts

```bash
npm run dev     # start dev server
npm run build   # production build
npm run start   # run the production build
npm run lint    # eslint
```
