# ☁️ Deploy My Atelier to Vercel (Free, 24/7, Works With PC Off!)

Everything in this folder is already configured for **Vercel (Free Hobby Plan — no credit card required)** with pure Python serverless APIs (`/api/health`, `/api/auth`, `/api/websearch`, `/api/rss`, `/api/read`, `/api/state`) and a **Private Passcode Lock**.

---

## Step 1 — Push to a Private GitHub Repo (1 min)
1. Go to https://github.com/new and create a **Private** repository (e.g., `my-atelier`).
2. In PowerShell inside `d:\percodingan\life-os`, run:
   ```powershell
   git remote add origin https://github.com/YOUR_USERNAME/my-atelier.git
   git branch -M main
   git push -u origin main
   ```
   *(Your personal `atelier-data.json` is automatically ignored by `.gitignore`, so your private notes are never pushed to GitHub!)*

---

## Step 2 — Deploy Free on Vercel (1 min)
1. Go to https://vercel.com/new and sign in with GitHub (Free Hobby plan).
2. Click **Import** next to your `my-atelier` repository.
3. Expand **Environment Variables** and add your Private Passcode:
   - **Key:** `ATELIER_PIN`
   - **Value:** *(pick any secret passcode, e.g. `2486` or a passphrase)*
4. Click **Deploy**! In ~20 seconds you’ll get your own private `https://my-atelier-xxxx.vercel.app` link!

---

## Step 3 — Install on Your Phone (Works Even With PC Turned Off!)
1. Open your new `https://...vercel.app` URL on your phone (works on Wi-Fi or 4G/5G!).
2. Enter your `ATELIER_PIN` passcode to unlock.
3. Save it as an app:
   - **Android (Chrome):** Menu **⋮** → **Install app** / **Add to Home screen**
   - **iPhone (Safari):** Share **↑** → **Add to Home Screen**
4. *(To copy your existing PC data over once: on PC click **⚙ → 📦 Save Backup (.json)**, then on your phone open **⚙ Backup & Data → Restore**!)*

---

## Optional Step 4 — Automatic 24/7 Cloud Sync Between Phone & PC (Free!)
By default on Vercel, each device saves privately in its own browser (and syncs anytime via Backup/Restore).
If you want **real-time automatic sync** between your Phone & PC even when your PC is off:
1. In your Vercel project → **Storage** tab → **Create Database** → pick **Upstash Redis** (Free tier).
2. Connect it to your project (Vercel automatically adds `KV_REST_API_URL` & `KV_REST_API_TOKEN` or `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN`).
3. Click **Redeploy** — My Atelier automatically detects the cloud database and syncs across all your devices behind your `ATELIER_PIN`!
