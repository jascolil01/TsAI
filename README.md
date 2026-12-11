# TsAI: Machine Troubleshooting Assistant

A web app that technicians install on an iPad to troubleshoot machines on the floor. They scan a
QR label on a machine (or search for it), and the app will answer questions from that machine's
manuals, schematics, PLC programs and repair history, citing the exact page it used.

The full plan is in [docs/PLAN.md](docs/PLAN.md). **Phase 1 (foundation) is built.** The document
library and AI chat come in the next phases.

## What works now

- **Install on iPad or phone.** In Safari, Share → Add to Home Screen. It opens full-screen like a
  regular app.
- **Sign-in.** Email and password. There is no public sign-up: admins create every account.
- **Three roles:**

  | Role | Can do |
  |---|---|
  | Technician | Find machines (search or QR scan) and view them. |
  | Lead | Everything a technician can, plus add and edit sites, models and machines, and print QR labels. |
  | Admin | Everything a lead can, plus create accounts, change roles, reset passwords and deactivate people. |

- **Sites, machine models and machines.** Each machine has a name, asset number, site, line/area,
  model, serial number and notes.
- **QR labels.** Every machine gets a permanent label code (like `EB94-TBEH`). Print 4 × 2 in labels
  on standard Letter sheets (Avery 5163) or on a label printer.
- **Scan QR.** Uses the iPad's back camera. Scanning a label with the normal Camera app works too.
  If the camera can't be used, type the code printed under the QR code.
- **Language preference.** Each person picks their language under Account. It isn't used yet; the
  AI will answer in it from Phase 3.

## Put it online (one-time, about 15 minutes)

You need a free [GitHub](https://github.com) account (you have one) and a
[Vercel](https://vercel.com) account. The database is Neon Postgres, which you add from inside
Vercel, so there is no separate account to manage.

> Vercel's free Hobby plan is meant for personal, non-commercial projects. It is fine for building
> and trying the pilot yourself. If the company adopts the tool, move to Vercel Pro or the
> company's own hosting.

1. **Get the code onto `main`.** Vercel publishes the `main` branch. This work is on the branch
   `claude/eloquent-curie-e76hmy`, so merge it into `main` with a pull request on GitHub (Claude
   can open the pull request; you click **Merge**).
2. **Make a secret.** Use a password generator to make a random password of at least 32
   characters. Keep it somewhere safe. This is your `BETTER_AUTH_SECRET`. It protects sign-ins; never
   share it.
3. **Create the Vercel project.** Sign in to Vercel with GitHub → **Add New… → Project** → import
   the **TsAI** repository. Under **Environment Variables** add:
   - Name `BETTER_AUTH_SECRET`, value: the secret from step 2.

   Click **Deploy**. **The first deploy will fail with "DATABASE_URL is not set." That is
   expected:** there is no database yet.
4. **Add the database.** In the project, open the **Storage** tab → **Create Database** →
   **Neon** → accept the defaults (pick the region closest to your plant) → connect it to this
   project for all environments. Leave any "environment variable prefix" box **empty**. Vercel
   then adds `DATABASE_URL` and `DATABASE_URL_UNPOOLED` by itself.
5. **Deploy again.** **Deployments** tab → the failed deployment → **⋯ → Redeploy**. This time the
   build creates the database tables and finishes. Vercel shows your address, for example
   `https://tsai-yourname.vercel.app`.
6. **Create your admin account right away.** Open `https://<your address>/setup` and create the
   first admin (you). This page only works while there are no accounts. After that it sends people
   to the sign-in page, so do it before sharing the address with anyone.
7. **Install it on the iPad.** Open the address in **Safari** → **Share** → **Add to Home Screen**.

After this, every change merged into `main` deploys automatically.

### Set up the pilot

Signed in as admin, the home page shows a "Get started" checklist:

1. **Sites:** add your plant(s).
2. **Models:** add machine models (manufacturer + model). Units of the same model will share
   manuals later.
3. **Machines:** add the 2–5 pilot machines.
4. **Labels:** print QR labels and stick them on the machines.
5. **Users:** create accounts for leads and technicians. Use **Generate** for a starting password
   and give it to them in person; they can change it under **Account**.

### Printing QR labels

- **Decide the app's final address before printing lots of labels.** Each QR code contains the
  address (e.g. `https://tsai-yourname.vercel.app/m/EB94TBEH`). The app's own scanner reads any
  TsAI label, but the iPad Camera app follows the printed address. If you later add a custom domain,
  set `APP_URL` to it (see below) and reprint.
- **Sheets:** Avery 5163 or any 4 × 2 in, 10-per-sheet Letter label. Print a test page on plain
  paper first and hold it against a label sheet to check alignment.
- **Label printer:** choose **Label printer** on the Labels page, then pick your printer and the
  4 × 2 in label size in the print dialog.
- In the print dialog set **Scale to 100%** (or "Actual size") and turn **off headers and footers**.
- For the shop floor, use durable polyester or laminated labels; paper labels don't last near oil
  and coolant.

### Settings (environment variables)

| Name | Needed? | What it is |
|---|---|---|
| `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | Yes | Set automatically when you connect Neon. |
| `BETTER_AUTH_SECRET` | Yes | The random secret from step 2. Changing it signs everyone out. |
| `APP_URL` | No | The address printed in QR labels. Defaults to your Vercel production address. Set it if you add a custom domain. |
| `BETTER_AUTH_URL` | No | The app's public address for sign-in. Detected automatically on Vercel. |

Change them in Vercel under **Settings → Environment Variables**, then redeploy.

## Security notes

- There is no public sign-up; only admins create accounts.
- After 8 wrong passwords for an email within 15 minutes, sign-in for that email pauses for
  15 minutes.
- Deactivating a person or resetting their password signs them out everywhere.
- Admins can't demote or deactivate their own account, so there is always at least one admin.
- Every action checks the person's role on the server, not just by hiding buttons.
- **Manuals and other documents never go into this GitHub repository.** From Phase 2 they live only
  in the app's file storage.

## For developers

Requirements: Node.js 20.9 or newer, and PostgreSQL 16 or newer.

```bash
npm ci
```

```bash
cp .env.example .env.local
```

Edit `.env.local` (database URL and a `BETTER_AUTH_SECRET`), then:

```bash
npm run db:migrate
```

```bash
npm run dev
```

Open <http://localhost:3000/setup> to create the first admin.

### Checks

| Command | What it does |
|---|---|
| `npm run typecheck` | TypeScript type check. |
| `npm run lint` | ESLint. |
| `npm test` | Unit tests (Node's test runner). |
| `npm run test:e2e` | End-to-end tests in Chromium with an iPad viewport. Needs an empty Postgres database it may wipe; set `E2E_DATABASE_URL` (default `postgres://postgres@127.0.0.1:5433/tsai_e2e`). Run `npm run build` first. |

### Database changes

Edit `src/db/schema.ts`, then run `npm run db:generate` to write a new migration into `drizzle/`.
Commit it. Migrations run automatically before every build (`npm run build`), so each Vercel deploy
updates the database.

### Stack

Next.js 16 (App Router) · React 19 · Tailwind CSS 4 · Better Auth (sign-in and roles) ·
Drizzle ORM · PostgreSQL (Neon) · `qrcode` and `qr-scanner` for labels · Playwright for tests.

```
src/
  app/(auth)/      sign-in and first-admin setup
  app/(app)/       signed-in pages: machines, scan, labels, manage/{sites,models,users}, account
  app/(app)/m/     where QR labels point (/m/<code>)
  components/      shared UI
  db/              database schema and connection
  lib/             auth, roles, validation, QR helpers
  proxy.ts         sends signed-out visitors to the sign-in page
drizzle/           database migrations
tests/             unit and end-to-end tests
```
