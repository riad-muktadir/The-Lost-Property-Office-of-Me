# The Lost Property Office of Me

*Some things you lost. Some you put down. Which do you want back?*

A cosy, mobile-first 2D picture-book daily web game built for the HSRW Interdisciplinary Project (*The Authenticity Game*). Every user signs in with their own account to play an isolated 28-night desk archive, receive surprises and nightly reminders in a dedicated Account Inbox, and switch between Light (*Normal*) and Dark (*Night*) modes.

## Features
- **Individual Accounts & Isolated Play:** Create Account & Sign In with email, password, full name, desk name, affiliation, quiet note, and reminder preferences. Each player’s game state syncs with their account ledger and user-scoped browser `IndexedDB` storage (including private resized photos and 5-second voice notes).
- **Main Admin Console:**
  - Inspect any clerk account’s profile and complete 28-night progress (entries, origins, missions, complaints, and shelf tags).
  - Edit or suspend user accounts, reset passwords, or delete non-primary-admin accounts.
  - Customize the scheduled **nightly notification time** (`HH:MM`) and email/Inbox templates, trigger manual nightly reminder dispatches, or deliver custom surprises and office announcements to all users or a specific clerk.
- **Per-Account Inbox (Top-Right Corner):** Every player has an Inbox accessible from the header icon displaying welcome orientations, nightly parcel notices, and Admin surprises.
- **28-Night Story Arc + Open Office:** Follow Mr. Crumb’s night-shift loop (`Receive → Question → Create Object → Trace → Decide → Stamp & Close`), Counter Visitors (Nights 16 & 18), Complaints Counter scenes (Nights 7, 14, 17 & Night 26 Hearing), Inspections (Nights 7, 14, 21, 28), Brass Compass (Night 23), Paper Lantern Release (Night 25), Unlabelled Box (Night 27), and the Monthly Authenticity Report (Night 28).
- **Light (*Normal*) & Dark Modes + Animated Growing Office:** Toggle between daylight archive parchment and midnight desk mode with an expressive animated facade.
- **Hidden Developer Mode:** For demos and playtesting, open Developer Mode using any of:
  - Press `Shift + D` on desktop
  - Tap the date badge in **Your Building Tonight** 5 times
  - Append `?dev=1` to the URL

## Main Admin & Email Configuration
1. **First-Run Main Admin Claim (Default Preview Flow):** If `ADMIN_EMAIL` and `ADMIN_PASSWORD` environment variables are not set, the login screen displays a one-time **Setup Main Admin** option to claim and set the password for the main administrative account.
2. **Environment Variables (Optional):** Set `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `SESSION_SECRET` in your environment/Secrets panel (see `.env.example`) to provision the Main Admin automatically.
3. **Optional SMTP Outbound Email:** Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM` to dispatch real emails alongside per-account Inbox notices. When SMTP is omitted, dispatches are delivered cleanly to every account’s in-app Inbox and logged in the Admin console.

## Local Development & Tests

```bash
npm install
npm run dev      # Starts Express full-stack + Vite dev server on port 3000
npm run lint     # TypeScript type-check (tsc --noEmit)
npm test         # Runs client & server unit tests (tsx --test)
npm run build    # Production Vite build into /dist
npm start        # Runs production server (node server.ts) on port 3000
```

## Replacing SVG Placeholders With Illustrated Art
See [`docs/ASSET_LIST.md`](docs/ASSET_LIST.md) for the complete checklist of 2D picture-book illustrations matching the components in `src/assets/svg/`.
