# Hunger Hub POS — Standalone (HTML/CSS/JS only)

A pure-frontend rebuild of the POS app. No Node, no Electron, no build step.

## How to run

Just **double-click `index.html`** to open it in your browser.
(Or right-click → Open with → Chrome/Edge/Firefox.)

That's it.

## Default accounts

- **Admin**: `admin` / `admin123`
- **Staff**: `staff` / `staff123`

Staff users see Dashboard, New Order, Orders, Reports.
Admin additionally sees Menu and Settings.

## Features

- Login + role-based nav
- Dashboard with today's stats + recent orders
- **New Order**: categories, search, cart, discount, GST, payment modes (Cash / UPI / Card / Split), customer info
- **Orders**: search / filter by date / payment, view details, cancel with reason, reprint
- **Reports**: date range, presets (Today / Last 7 / Last 30), CSV export, PDF export (via browser Print)
- **Menu** (admin): categories CRUD, items CRUD, toggle availability
- **Settings** (admin): cafe profile, tagline, address, phone, GSTIN, GST %, printer size, logo upload, footer message
- **Print receipt**: formatted 80mm thermal-style receipt; uses browser print dialog — choose "Save as PDF" or send to any printer

## Data storage

Live data is kept in your browser's `localStorage` under the key `hungerhub_db_v1`.
For durable backups, use **Settings → Backup & Restore**:

- **Export Data** — downloads a JSON backup (`hungerhub-backup-YYYY-MM-DD.json`).
  Your browser will save it to your Downloads folder; move it into the `data/`
  folder here to keep backups organized with the app.
- **Import Data** — pick a JSON file to restore (replaces all current data).
- **Reset to defaults** — wipes storage and re-seeds the sample menu.

Note: browsers cannot write files to a specific folder automatically for
security reasons, so backups go through the Downloads folder first.

## Files

- `index.html` — markup & shell
- `styles.css` — all styles (hand-written, no framework)
- `app.js` — database, API, router, pages, receipt printing
- `data/` — put your JSON backups here
