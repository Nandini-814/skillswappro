# SkillSwap – Deployment Guide
**Backend → Render** | **Frontend → Vercel**

---

## What Was Fixed

| # | Issue | Fix Applied |
|---|-------|-------------|
| 1 | `vite.config.js` was corrupted (App.jsx contents merged into it) | Rewrote vite.config.js cleanly |
| 2 | No `start` script in `backend/package.json` (Render needs it) | Added `"start": "node server.js"` |
| 3 | Socket.IO CORS hardcoded to `http://localhost:5173` | Changed to read from `CLIENT_URL` env variable |
| 4 | All 40+ frontend API calls used hardcoded `http://localhost:5000` | All now use `import.meta.env.VITE_API_URL` via `src/config/api.js` |
| 5 | `Notification.js` model had a **syntax error** (double comma in enum array) | Removed double comma |
| 6 | `multer` destinations used relative paths like `./uploads/...` (breaks on Render) | Changed to `__dirname`-based absolute paths with auto `mkdirSync` |
| 7 | `sendMessage` generated media URLs hardcoded to `http://localhost:5000` | Changed to use `process.env.BASE_URL` |
| 8 | `/api/sessions/upcoming` called by frontend but **route did not exist** | Added `getUpcomingSessions` controller + route |
| 9 | No `vercel.json` (React SPA routing breaks on Vercel without it) | Added `vercel.json` with catch-all rewrite |
| 10 | No `.env.example` files | Created for both backend and frontend |
| 11 | Uploaded sample images committed to repo | Removed; kept empty dirs with `.gitkeep` |
| 12 | `temp.jsx` leftover file in client root | Deleted |

---

## Prerequisites

- [MongoDB Atlas](https://www.mongodb.com/atlas) account with a free cluster
- [Render](https://render.com) account (free tier works)
- [Vercel](https://vercel.com) account (free tier works)
- Your code pushed to a **GitHub repository**

---

## Step 1 – Set Up MongoDB Atlas

1. Go to [mongodb.com/atlas](https://www.mongodb.com/atlas) → **Create a free cluster**
2. Under **Database Access** → Add a new user with a username + password. Save them.
3. Under **Network Access** → Add IP Address → choose **Allow Access from Anywhere** (`0.0.0.0/0`)
4. Click **Connect** on your cluster → **Connect your application** → copy the connection string
   - It looks like: `mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority`
   - Replace `<password>` with your actual password
   - Add your database name before `?`: `...mongodb.net/skillswap?retryWrites=...`

---

## Step 2 – Deploy Backend on Render

### 2a. Push your project to GitHub
Make sure both `backend/` and `client/` folders are committed and pushed.

### 2b. Create a new Web Service on Render
1. Go to [render.com](https://render.com) → **New +** → **Web Service**
2. Connect your GitHub account and select your repository
3. Fill in the settings:

| Setting | Value |
|---------|-------|
| **Name** | `skillswap-backend` (or any name) |
| **Root Directory** | `backend` |
| **Runtime** | `Node` |
| **Build Command** | `npm install` |
| **Start Command** | `npm start` |
| **Instance Type** | Free |

### 2c. Add Environment Variables
In Render → your service → **Environment** tab, add each variable:

| Key | Value |
|-----|-------|
| `MONGO_URI` | Your MongoDB Atlas connection string |
| `JWT_SECRET` | A long random string (e.g. `sk-abc123xyz789...` — at least 32 chars) |
| `ADMIN_EMAIL` | `admin@yourdomain.com` |
| `ADMIN_PASSWORD` | A strong password for the admin account |
| `ADMIN_NAME` | `Administrator` |
| `CLIENT_URL` | *(Leave blank for now — fill in after Vercel deployment)* |
| `BASE_URL` | *(Leave blank for now — fill in after deploy: will be your Render URL)* |
| `NODE_ENV` | `production` |

4. Click **Create Web Service**. Wait ~3–5 minutes for the first deploy.
5. After deploy succeeds, copy your Render URL: `https://skillswap-backend.onrender.com`
6. Come back → **Environment** → update:
   - `BASE_URL` = `https://skillswap-backend.onrender.com`

---

## Step 3 – Deploy Frontend on Vercel

### 3a. Create a new project on Vercel
1. Go to [vercel.com](https://vercel.com) → **Add New** → **Project**
2. Import your GitHub repository
3. Fill in settings:

| Setting | Value |
|---------|-------|
| **Framework Preset** | `Vite` |
| **Root Directory** | `client` |
| **Build Command** | `npm run build` |
| **Output Directory** | `dist` |

### 3b. Add Environment Variable
Under **Environment Variables**, add:

| Key | Value |
|-----|-------|
| `VITE_API_URL` | `https://skillswap-backend.onrender.com` *(your Render URL)* |

4. Click **Deploy**. Wait ~2 minutes.
5. Copy your Vercel URL: `https://skillswap-xyz.vercel.app`

---

## Step 4 – Connect Frontend ↔ Backend (CORS)

1. Go back to **Render** → your backend service → **Environment**
2. Update `CLIENT_URL` = `https://skillswap-xyz.vercel.app` *(your actual Vercel URL)*
3. Render will auto-redeploy. Wait ~1 minute.

---

## Step 5 – Verify Everything Works

1. Visit your Vercel URL → the homepage should load
2. Register a new user
3. Log in with that user
4. Try logging in with the admin credentials you set in Render env vars
5. Admin should land on `/admin` dashboard
6. Test skill matching, chat, and notifications

---

## Important Notes

### ⚠️ Render Free Tier Spin-Down
Render free services **spin down after 15 minutes of inactivity**. The first request after idle takes ~30 seconds to wake up. This is normal on the free tier. To avoid this, upgrade to Render's paid tier or use a cron service like [UptimeRobot](https://uptimerobot.com) to ping your backend every 10 minutes.

### ⚠️ File Uploads on Render
Render's free tier has an **ephemeral filesystem** — uploaded files (profile pictures, message attachments) are **lost on each redeploy or restart**. For production:
- Use [Cloudinary](https://cloudinary.com) (free tier available) for image uploads
- Or use AWS S3 / Supabase Storage

This is a known limitation of free hosting. The app still works for testing, but uploaded images will reset.

### Local Development
```bash
# Backend
cd backend
cp .env.example .env
# Fill in your .env values
npm install
npm run dev   # or: node server.js

# Frontend (new terminal)
cd client
# .env.development already has VITE_API_URL=http://localhost:5000
npm install
npm run dev
```

---

## Environment Variables Quick Reference

### Backend (`backend/.env`)
```
MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/skillswap?retryWrites=true&w=majority
JWT_SECRET=your_super_long_random_secret_here
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=StrongPassword123!
ADMIN_NAME=Administrator
CLIENT_URL=https://your-app.vercel.app
BASE_URL=https://your-backend.onrender.com
PORT=5000
NODE_ENV=production
```

### Frontend (`client/.env.production` — set on Vercel dashboard, not committed)
```
VITE_API_URL=https://your-backend.onrender.com
```
