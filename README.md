# LabTrack Pro — Smart Laboratory Asset Management System

**VESIT · Electronics & Computer Science Department**
*Every Asset. Every Laboratory. One Platform.*

A commercial-grade SaaS-style web application for managing laboratory equipment, inventory, maintenance, borrowing, and analytics — built with seed data modeled on the audit reports for Labs 201, 202A, 202B, 203, 205, 206 and 209.

## 🚀 Getting Started

No build step, no server required.

1. Unzip the project.
2. Open `index.html` (or `pages/index.html`) in any modern browser — Chrome, Edge, or Firefox recommended.
3. Sign in with **any email + any password (4+ characters)** and pick a role. This is a front-end demo, so authentication is simulated — there's no backend yet (see *Roadmap*).

All data lives in your browser's `localStorage`, seeded on first load from `data/inventory.json`. Everything you add, edit, or delete (equipment, maintenance tickets, borrow requests, users) persists across reloads on the same browser. Use the browser DevTools → Application → Local Storage to reset (`labtrack_pro_data_v1`), or just use a different browser profile for a clean seed.

## 📦 What's included

| Module | Page | Highlights |
|---|---|---|
| Login | `pages/index.html` | Glassmorphism card, role selection, animated gradient background |
| Dashboard | `pages/dashboard.html` | Hero, 6 live stat cards, 3 Chart.js charts, laboratory health bars, activity timeline, quick actions |
| Laboratories | `pages/labs.html` | Premium cards for all 7 labs — count, value, health, status |
| Laboratory detail | `pages/laboratory.html` | Per-lab equipment table with search/filter/sort |
| Inventory | `pages/inventory.html` | Global search, lab + status filters, sortable columns, pagination, CSV export |
| Equipment CRUD + Drawer | shared component | Add/Edit modal, right-side details drawer with maintenance & borrow history, QR placeholder |
| Maintenance | `pages/maintenance.html` | Drag-and-drop Kanban board (Pending → In Progress → Completed) |
| Borrowing | `pages/borrowing.html` | Request form, Approve / Reject / Return actions, history |
| Reports | `pages/reports.html` | Dashboard / Equipment / Maintenance / Laboratory reports, charts, Print / CSV export |
| Users | `pages/users.html` | Role-based access (Administrator-only), CRUD for Faculty/Students/Lab Assistants/Admins |

## 🎨 Design system

- **Font:** Poppins (Google Fonts)
- **Palette:** Primary `#14B8A6`, Primary Dark `#0F766E`, Sidebar `#082032`, Background `#F5F7FB`
- **Radius:** 20px · **Motion:** 0.3s ease
- Fade in / fade up / hover lift / ripple buttons / sidebar slide / counter animation / chart animation — all implemented in `assets/css/animations.css`

## 🗂 Folder structure

```
LabTrack-Pro/
├── index.html                 → redirects to pages/index.html
├── README.md
├── assets/
│   ├── css/
│   │   ├── variables.css      → palette, radius, shadows, motion tokens
│   │   ├── components.css     → sidebar, topbar, cards, tables, modals, drawer, kanban, forms, toasts
│   │   ├── animations.css     → fade/hover/ripple/sidebar-slide/keyframes
│   │   ├── login.css / dashboard.css / labs.css / laboratory.css / maintenance.css / reports.css
│   └── js/
│       ├── utils.js           → data layer (localStorage), session, formatters, shared shell (sidebar/topbar)
│       ├── equipment-form.js  → shared Add/Edit modal + details drawer
│       ├── login.js / dashboard.js / labs.js / laboratory.js / inventory.js
│       ├── maintenance.js / borrowing.js / reports.js / users.js
├── data/
│   └── inventory.json         → seed data (equipment across 7 labs)
└── pages/
    ├── index.html (login) · dashboard.html · labs.html · laboratory.html
    ├── inventory.html · maintenance.html · borrowing.html · reports.html · users.html
```

## 📊 Data model

Every equipment record follows:

```json
{
  "id": 1,
  "grr": "4632",
  "name": "Function generator",
  "description": "Scientech-1MHz, ST-4060",
  "quantity": 5,
  "cost": 6000,
  "purchaseYear": "2007",
  "supplier": "",
  "poNumber": "PO-2579, IND-751.",
  "laboratory": "Lab 201",
  "status": "Working",
  "maintenanceHistory": [],
  "borrowHistory": []
}
```

Dashboard statistics (total equipment, working count, maintenance count, asset value, laboratory health) are **always computed live from `data/inventory.json` + your edits** — nothing is hardcoded.

## 🔌 Backend-ready

The front-end is deliberately backend-agnostic. To wire up the planned **Node.js + Express + MySQL** stack:

1. Replace `LT.loadData()` / `LT.save()` in `assets/js/utils.js` with `fetch()` calls to your REST API (`/api/equipment`, `/api/maintenance`, `/api/borrowing`, `/api/users`).
2. Keep the same JSON shape — every page already reads/writes through the `LT` data layer, so no page-level code needs to change.
3. Swap the simulated login in `login.js` for a real `/api/auth/login` call and store a JWT instead of the demo session object.
4. Deploy: frontend → Vercel, backend → Railway/Render, database → MySQL.

## 🧭 Roadmap / not yet implemented

- Real authentication & password hashing (currently a front-end demo login)
- True PDF generation (currently uses the browser print dialog → "Save as PDF")
- Multi-user real-time sync (currently per-browser `localStorage`)
- QR code generation (currently a styled placeholder in the equipment drawer)

---
Built for the ECS Department, VESIT · Summer Internship Project.
