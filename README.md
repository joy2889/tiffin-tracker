# DabbaNote — Free Tiffin Delivery Tracker

A sleek, minimalist, zero-cost web app to track daily breakfast, lunch, and dinner tiffin deliveries, spot skip trends, calculate monthly bills, and export shareable PDFs for your tiffin vendor.

## Default Login
- **Username:** `tiffin`
- **Password:** `dabba2026`
*(Change anytime inside **Settings & Backup**.)*

## Features
- **Monthly Cycle Plans**: Prompts at the start of every new month (try switching to **January 2027**!) to pick **Breakfast & Dinner**, **Lunch & Dinner**, **Breakfast & Lunch**, **All 3 Meals**, or a custom mix.
- **Individual Extra Markers**: Even if a meal isn't in the monthly plan (e.g., an extra Lunch on a B+D plan), log it in one tap — it counts toward totals and billing automatically.
- **Pause Date Ranges**: Bulk-mark vacations or vendor holidays as skipped.
- **Analytics & Trends**: Day-of-week delivery/skip chart, meal-wise completion bars, skip reason breakdown, longest no-skip streak, savings from skipped meals, and month-over-month comparison.
- **Consolidation & PDF Export**: Client-side A4 PDF statement (`jspdf`) with vendor details, meal-wise totals, net payable, and day-by-day color-coded log — plus **1-tap WhatsApp summary share**.
- **Free 9:30 PM Reminders**:
  1. In-app evening banner + Browser Notifications.
  2. One-tap **`.ics` repeating daily phone alarm** (works offline on iOS/Android Google Calendar & Apple Calendar).
  3. Free **GitHub Actions + CallMeBot WhatsApp** cron template (`.github/workflows/tiffin-reminder.yml.example`).
- **100% Free Hosting & Storage**: Pure client-side React + Vite app stored in `localStorage` with JSON Backup Export & Restore.

## Run Locally
```bash
npm install
npm run dev
```

## Deploy Free Forever ($0/month)
- **Cloudflare Pages / Vercel Hobby / Netlify Free**: Connect your GitHub repo, build command `npm run build`, output directory `dist`.
- **GitHub Pages**: Build `dist/` and publish via GitHub Pages (free for public repos).
