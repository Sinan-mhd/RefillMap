# RefillMap — LPU Campus Water Refill Finder

**INT335 Design Thinking Project (ID: P16)**  
*The Empty Bottle Problem: Drinking Water Access and Refill Behaviour*  
Lovely Professional University (LPU), Phagwara, Punjab, India.

---

## Architecture Overview

- **Frontend**: React 18 + TypeScript + Vite + Tailwind CSS + Leaflet / OpenStreetMap + PWA (`manifest.webmanifest` & `sw.js`)
- **Hosting**: Vercel (`vercel.json` SPA rewrites for direct URL navigation & refresh on every route)
- **Shared Database & Auth**: Supabase (PostgreSQL + Row Level Security + Supabase Auth + Realtime sync across devices)
- **Offline / Local Fallback**: Automatically falls back to browser `localStorage` demo mode when `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` are not configured

---

## 1. Local Setup

### Prerequisites
- Node.js 18+ (`npm.cmd` in Windows PowerShell if `.ps1` scripts are restricted)

### Install & Run
```powershell
npm.cmd install
npm.cmd run dev
```

Without `.env.local`, the app runs in **Local Demo Mode** using `localStorage`.

---

## 2. Supabase Backend Setup (Shared Database & Secure Admin Auth)

### Step A — Create a Supabase Project
1. Sign in at [supabase.com](https://supabase.com/) and click **New Project**.
2. Choose a project name (e.g., `refillmap-lpu`), database password, and region (e.g., `ap-south-1` Mumbai).

### Step B — Run Schema & Row Level Security (`supabase/schema.sql`)
1. Open **SQL Editor → New Query** in the Supabase Dashboard.
2. Copy the full contents of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**.
   - Creates `campus_blocks`, `water_stations`, `issue_reports`, and `admin_users` with strict input validation `CHECK` constraints.
   - Enables **Row Level Security (RLS)**:
     - Public (`anon`) users can **read** blocks, stations, and community reports, and **insert** new `Pending` reports safely.
     - An `AFTER INSERT` trigger (`handle_new_issue_report`) automatically flags `Working` / `Unknown` stations as `Needs verification` without granting `anon` direct `UPDATE` access on stations or marking stations unavailable from a single report.
     - Only authenticated users registered in `public.admin_users` (`public.is_admin()`) can edit blocks, add/update stations, set GPS coordinates, or approve/reject/resolve reports.

### Step C — Seed Initial 57 Blocks & Demo Records (`supabase/seed.sql`)
1. Open another **SQL Editor → New Query** tab.
2. Copy [`supabase/seed.sql`](supabase/seed.sql) and click **Run**.
   - Inserts `Block 1` through `Block 57` as placeholders (`latitude = NULL, longitude = NULL`) plus clearly labelled `is_demo = true` sample stations and reports.

### Step D — Create an Admin Account
1. In Supabase Dashboard, go to **Authentication → Users → Add user → Create new user**.
2. Enter your admin email & password (check **Auto Confirm User**).
3. Copy the new user's **UUID** (`User UID`).
4. In **SQL Editor**, run:
   ```sql
   INSERT INTO public.admin_users (user_id, email)
   VALUES ('PASTE-USER-UUID-HERE', 'your-admin-email@example.com');
   ```
   > **Security note**: Never expose your Supabase `service_role` key in frontend code or `.env` files prefixed with `VITE_`. Only use the **Project URL** and **anon / publishable** key.

### Step E — Test Locally with Supabase
1. Copy `.env.example` to `.env.local`:
   ```env
   VITE_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR-ANON-OR-PUBLISHABLE-KEY
   ```
2. Restart `npm.cmd run dev` and open `http://localhost:5173/`.
3. Submit a report in one browser (or incognito window) and confirm it appears in another browser session.
4. Open `/admin`, sign in with your Supabase Admin email & password, and verify approving/resolving reports and adding coordinates syncs across browsers.

---

## 3. Vercel Production Deployment

### Option A — Deploy via Vercel Dashboard (Recommended)
1. Push this repository to GitHub/GitLab/Bitbucket (`.gitignore` excludes `.env*`, `node_modules`, and `dist`).
2. Log in at [vercel.com](https://vercel.com/) → **Add New… → Project** → import your repository.
3. Framework Preset will auto-detect **Vite** (`vercel.json` handles build output `dist` and SPA route rewrites).
4. Under **Environment Variables**, add:
   - `VITE_SUPABASE_URL` = your Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` = your Supabase `anon` / `publishable` key
5. Click **Deploy**.

### Option B — Deploy via Vercel CLI
```powershell
npx vercel
npx vercel env add VITE_SUPABASE_URL
npx vercel env add VITE_SUPABASE_ANON_KEY
npx vercel --prod
```

---

## 4. Verification Checklist After Deployment

1. **Direct Route Refresh**: Visit `/`, `/map`, `/blocks`, `/blocks/block-14`, `/stations/STN-14-01`, `/report`, `/about`, and `/admin` directly and press **Refresh (F5)** — every route should load without `404`.
2. **Cross-Device Sync**: Submit a sample report on your phone and confirm it appears in Desktop browser & Admin Queue.
3. **Security Check**: Confirm unauthenticated users cannot edit stations/blocks, and signed-in non-admin users are rejected by RLS.
4. **Mobile & PWA**: Open on iOS/Android Chrome/Safari — verify bottom navigation, touch map pan/zoom, and **Add to Home Screen / Install App**.

---

## 5. Replacing Demo Data with Verified LPU Campus Data

1. Sign in at `/admin` with your authorized admin account.
2. In **Campus Blocks**, rename placeholder blocks (e.g., Block 14) and add descriptions.
3. In **Water Stations**, register verified RO units / water coolers, uncheck **Mark as Demo Data**, and click **Pick on Map** to store verified GPS coordinates.
4. Use **Export Stations CSV** / **Export Reports CSV** anytime for backups.
