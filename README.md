# daymark. by TekPreneur

An offline-first project task tracker, schedule variance dashboard, and Friday weekly email report generator built for analysts and individual contributors.

**daymark.** runs entirely in your browser with local persistence (IndexedDB with automatic `localStorage` fallback), bundled fonts, and Progressive Web App (PWA) installability—no backend, accounts, or internet connection required after the first load.

---

## Key Features

- **Multi-Project Management**
  - Create, edit, color-code, archive, and delete projects with client/team labels, descriptions, and target dates.
  - Track project-level progress averages and task completion ratios.

- **Task Tracking with Planned vs. Actual Schedules**
  - Track status (`Not Started`, `In Progress`, `Blocked`, `Completed`), priority (`Low`, `Medium`, `High`, `Urgent`), progress (`0–100%`), notes, and performance impact statements.
  - Record **Planned Start Date**, **Planned End Date** (also drives due-date filters, sorting, and overdue checks), **Actual Start Date**, and **Actual End Date**.
  - Moving a task to **In Progress** auto-fills an empty Actual Start Date; moving to **Completed** auto-fills an empty Actual End Date and locks progress to `100%`.
  - Inline validation prevents end dates from falling before start dates.
  - Automatic schedule variance indicators (`early`, `on time`, `late` / `overdue`) across Table and Board views.

- **Interactive Overview Dashboard**
  - At-a-glance KPIs for active projects, task counts, completion, progress, and overdue work.
  - Visual charts for **Status Breakdown**, **Priority Mix**, and **Project Progress**.
  - Fast inline filters for search, project, and status.

- **Table & Board Views**
  - Switch between a sortable data table and a Kanban-style board grouped by status.
  - Filter by project, status, priority, schedule window (`All`, `Overdue`, `This Week`, `Next 7 Days`, `No Date`), archived state, and sort order.

- **Friday Weekly Report Generator (for Ms. Thess)**
  - Compiles **Completed**, **In Progress**, **Blocked**, and **Upcoming** work for any Monday–Friday workweek.
  - Customizable tone (`Warm`, `Formal`, `Concise`), recipient/sender details (default recipient: **Ms. Thess**, default sender role: **Analyst**), grouping by project, intro/closing notes, and toggles for schedule dates, priorities, progress, notes, and impact statements.
  - One-click **Copy**, **Open in Mail (`mailto:`)**, **Download `.eml`**, and **Save Snapshot** history for past weekly reports.

- **Task Impact Generator & Performance Evaluation Summary**
  - Offline, deterministic generator that drafts evaluation-ready **Impact Statements** for every task using project context, priority, progress, notes, and delivery timeliness (early, on time, or late vs. planned end date).
  - Dedicated **Impact Summary** tab inside Reports to review and copy consolidated accomplishments for performance evaluations.

- **Offline-First Storage, Backups & Themes**
  - Persists automatically in IndexedDB (`CadenceTrackerDB`) with a `localStorage` fallback (`cadence_workspace_v1`).
  - Automatic backward-compatible migration for older backups and saved tasks.
  - Export full workspace backups as **JSON**, export tasks (including schedule dates and impact statements) as **CSV**, or import a JSON backup at any time.
  - Reset to sample data or clear all data with confirmation modals.
  - Light and Dark mode (`cadence_theme` persisted locally).

- **Installable PWA**
  - Includes a web app manifest, icons, and a service worker (`public/sw.js`) for offline caching (network-first for navigation, cache-first for static assets).
  - Install as a standalone desktop or mobile app via your browser's install prompt or the **Settings** view.

---

## Tech Stack

- **Framework:** React 19 + TypeScript
- **Build Tool:** Vite 8
- **Styling:** Tailwind CSS v4
- **Icons:** Lucide React
- **Typography:** Self-hosted `@fontsource/plus-jakarta-sans`, `@fontsource/dm-sans`, and `@fontsource/ibm-plex-mono` (works offline)
- **Persistence:** IndexedDB with `localStorage` fallback
- **Testing:** Node.js test runner (`node:test`) via `tsx`

---

## Getting Started

### Prerequisites

- **Node.js** (v18+ recommended; v20+ for built-in test runner compatibility)
- **npm**

### Local Development

```bash
# 1. Clone the repository
git clone <your-repo-url>
cd <your-repo-folder>

# 2. Install dependencies
npm install

# 3. Start the dev server (runs on http://localhost:3000)
npm run dev
```

### Build & Preview Production

```bash
# Build the static app into dist/
npm run build

# Preview the production build locally
npm run preview
```

### Type-Check & Unit Tests

```bash
# TypeScript type-check (no emit)
npm run lint

# Run unit tests for dates, metrics, schedule variance, reports, impact, and CSV/JSON helpers
npx tsx --test src/utils/logic.test.ts
```

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the Vite dev server on port `3000` (`--host=0.0.0.0`). |
| `npm run build` | Builds the production bundle into `dist/`. |
| `npm run preview` | Serves the production build locally to test offline/PWA behavior. |
| `npm run lint` | Runs TypeScript type checking (`tsc --noEmit`). |
| `npm run clean` | Removes build output (`dist/` and `server.js`). |

---

## Project Structure

```text
├── public/
│   ├── manifest.webmanifest   # PWA manifest for daymark.
│   ├── sw.js                  # Service worker for offline caching
│   ├── icon.svg               # App SVG icon
│   ├── apple-touch-icon.png   # iOS home-screen icon
│   └── pwa-*.png              # Installable app icons (192, 512, maskable)
├── src/
│   ├── components/
│   │   ├── Charts.tsx         # Status breakdown, priority mix, and project progress visuals
│   │   ├── ConfirmModal.tsx   # In-app confirmation dialogs
│   │   ├── OverviewView.tsx   # Metrics dashboard and quick filters
│   │   ├── ProjectModal.tsx   # Create/edit project modal
│   │   ├── ProjectsView.tsx   # Project directory and archive management
│   │   ├── ReportView.tsx     # Friday weekly email report & Impact Summary tabs
│   │   ├── SettingsView.tsx   # Profile defaults, JSON/CSV import & export, PWA install, resets
│   │   ├── Sidebar.tsx        # Primary navigation rail
│   │   ├── TaskModal.tsx      # Create/edit task form with schedule dates & impact generator
│   │   ├── TasksView.tsx      # Filterable, sortable Table and Board task views
│   │   └── TopBar.tsx         # Header bar, quick actions, and theme toggle
│   ├── data/
│   │   └── seed.ts            # Realistic starter projects and tasks
│   ├── db/
│   │   └── storage.ts         # IndexedDB + localStorage persistence & schema migration
│   ├── hooks/
│   │   ├── usePWAInstall.ts   # Install prompt & iOS guidance detection
│   │   ├── useTheme.ts        # Light/dark theme persistence
│   │   └── useWorkspace.ts    # Centralized state, CRUD actions, and auto-fill rules
│   ├── utils/
│   │   ├── csv.ts             # CSV export and JSON backup validation
│   │   ├── dates.ts           # Workweek bounds, overdue checks, schedule validation & variance
│   │   ├── impact.ts          # Deterministic task impact & evaluation summary generator
│   │   ├── logic.test.ts      # Unit tests for core business logic
│   │   ├── metrics.ts         # Dashboard KPIs, filtering, and sorting
│   │   └── report.ts          # Weekly email compiler, mailto:, and .eml builders
│   ├── App.tsx                # Application shell and view routing
│   ├── index.css              # Tailwind CSS import and theme variables
│   ├── main.tsx               # App entry point and service worker registration
│   └── types.ts               # Shared TypeScript interfaces, labels, and defaults
├── index.html                 # HTML entry point & PWA/OpenGraph metadata
└── vite.config.ts             # Vite build configuration
```

---

## Using the App

1. **Customize Your Defaults:** Open **Settings** to set your name, role (defaults to **Analyst**), report recipient (defaults to **Ms. Thess**), recipient email, and preferred report tone.
2. **Manage Projects & Tasks:** Add projects under **Projects**, then log tasks under **Tasks** with planned/actual start and end dates, priority, status, progress, notes, and a generated or custom **Impact** statement.
3. **Review Progress:** Check **Overview** to monitor completion rates, overdue items, priority mix, and project health at a glance.
4. **Send Friday Reports:** Open **Friday Report** to generate a structured email summarizing completed, in-progress, blocked, and upcoming work. Copy it, open it in your mail client, download it as an `.eml` file, or save a snapshot.
5. **Prepare Evaluations:** Switch to the **Impact Summary** tab inside **Friday Report** to collect impact statements across your completed and active work.
6. **Back Up Your Data:** Periodically run **Export JSON Backup** or **Export Tasks CSV** from **Settings** before clearing browser storage or switching devices.

---

## Installing as an Offline App (PWA)

- **Chrome / Edge (Desktop & Android):** Open the built app, click the install icon in the address bar (or use **Install App** inside **Settings**).
- **Safari (iOS):** Tap **Share** → **Add to Home Screen**.
- After installation, **daymark.** opens in its own window and continues working offline with all data stored locally on your device.

> **Note on Browser Storage:** Because data lives strictly in your browser (`IndexedDB` / `localStorage`), clearing site data or switching browsers/devices will not carry your workspace over automatically. Use **Export JSON Backup** regularly to keep a portable copy.

---

## Deploying

Because **daymark.** builds to pure static files in `dist/`, you can deploy it to any static host (GitHub Pages, Netlify, Vercel, Cloudflare Pages, etc.) with:

- **Build command:** `npm run build`
- **Output directory:** `dist`

No environment variables or server-side secrets are required to run the app.

---

## Assumptions & Notes

- Sample seed data loads on first visit so you can explore the dashboard and Friday report immediately; you can clear it anytime in **Settings → Clear All Data**.
- Task impact statements and Friday reports are generated locally using deterministic templates—no external AI services or network calls are made.
- If you previously used an older backup where tasks only had `dueDate`, importing or loading it automatically migrates `dueDate` into `plannedEndDate` and derives `actualEndDate` for completed tasks when `completedAt` is present.

---

## License

Add your preferred license (for example, MIT or Apache-2.0) here before publishing publicly.
