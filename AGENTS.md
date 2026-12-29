# SpinFoundry — System Memory & Agent Operating Rules

Welcome to the **SpinFoundry** architecture manual. This document serves as the long-term system memory and operational protocol for autonomous AI agents, automated workflows, and human contributors maintaining and expanding the platform.

---

## 1. Executive Summary & Core Philosophy

SpinFoundry is hosted on **Cloudflare Pages** (`spinfoundry.pages.dev`) via GitHub (`SpinFoundry/SpinFoundry`). It is a **personal platform for hyper-specific, tailor-made utility micro-apps** built for an audience of one (and optionally family/household) around real daily workflows, hobbies, and habits.

### What SpinFoundry Is Not
SpinFoundry is **not** an SEO engine, a content farm, or a monetized product catalog. There are **no** affiliate modules, **no** ads, **no** tracking scripts, **no** editorial filler articles, and **no** generic mass-market bloat.

### Core Infrastructure & Design Invariants

* **Zero-Build Vanilla Frontend:** Pure HTML5, CSS3, and ES6+ JavaScript (inline scripts or modular ES modules). No React, Vue, Svelte, or client-side npm/Vite bundler runtime. Everything the browser downloads is directly executable.
* **Precompiled Tailwind + Bespoke Per-App Styling:** Shared utilities are precompiled into a single purged, minified static stylesheet at `/assets/styles.css`. The Tailwind Play CDN (`<script src="https://cdn.tailwindcss.com">`) is **strictly prohibited in production**. Dedicated apps may also ship their own `app.css` and purpose-built theme (minimalist light mode as the default for quick utilities, or custom dark/high-contrast themes where usage demands it, such as `ma-mediatheque`, `vector-td-deckbuilder`, or `mon-carnet-muscu`).
* **Cloudflare Pages Native Routing:** Every app lives in its own isolated subfolder containing a standalone `index.html` (e.g., `/mon-carnet-muscu/index.html`), accessible at `/mon-carnet-muscu/`.
* **Local-First with Optional Cloudflare Functions & D1:** Client-side persistence (`localStorage`, IndexedDB, PWA offline cache) is the default. When an app benefits from multi-device sync, household sharing, or external metadata, it may use lightweight **Cloudflare Pages Functions** (`/functions/api/*`), **Cloudflare D1 SQLite** storage, shared household PIN protection (`functions/_shared/pin-auth.js`), external metadata proxies, and opt-in user-keyed AI helpers (e.g., DeepSeek / Gemini).
* **Deterministic Core Logic:** All calculations, conversions, timers, scoring, layouts, and trackers execute natively and deterministically in client-side JavaScript. Optional AI features are strictly assistive (suggestions, enrichment, advice) and never sit in deterministic calculation paths.
* **Context-First Ergonomics & Language Freedom:** Interfaces are tailored to their real usage context (e.g., 360px one-handed mobile use at the gym, tablet bedtime reading, or desktop canvas work). Individual apps may be written in **French or English** depending on the personal use case.

---

## 2. Repository Layout

```text
/
├── index.html                  # Main Catalog Hub (directory with search & category filters)
├── README.md                   # Public project overview and catalog table
├── registry.json               # Single source of truth for all apps and categories
├── sitemap.xml                 # URL index — kept synced with registry.json
├── AGENTS.md                   # System memory & operating rules (this file)
├── tailwind.config.js          # Tailwind CLI content scanning configuration
├── assets/
│   ├── input.css               # Tailwind source directives & custom base styles
│   └── styles.css              # Compiled, purged, minified static production CSS
├── functions/                  # Optional Cloudflare Pages Functions backend
│   ├── _shared/
│   │   └── pin-auth.js         # Shared household PIN auth helper (SHA-256)
│   └── api/
│       ├── schema.sql          # Cloudflare D1 SQLite schema for synced apps
│       └── *.js                # D1 CRUD, metadata proxies, opt-in AI endpoints
└── [tool-folder-name]/         # Standalone micro-app
    ├── index.html              # App entry point (linking /assets/styles.css and/or app.css)
    ├── app.css                 # Optional bespoke stylesheet
    ├── app.js / js/            # Optional modular ES6+ application code
    ├── manifest.json           # Optional PWA manifest (+ icon.svg / PNG icons)
    ├── sw.js                   # Optional service worker for offline caching
    └── tests/                  # Optional lightweight unit tests (e.g. unit.test.mjs)
```

---

## 3. Categories & Taxonomy

`registry.json` defines the pragmatic organizational buckets used by the hub. These 9 categories are currently defined:

| Slug | Category Label | Emoji | Purpose |
| :--- | :--- | :---: | :--- |
| `finance` | Finance & Wealth | 📊 | Compounding, amortization, tax, FIRE, and currency tools |
| `nutrition` | Nutrition & Kitchen | 🥗 | Baker's percentages, meal planning, recipes, scaling |
| `conversions` | Measures & Conversions | 📏 | Unit conversions, workout trackers, timers, geometry |
| `simulations` | Simulations & Physics | 🧪 | Canvas physics, celestial orbits, cellular automata |
| `games` | Mini-Games & Puzzles | 🕹️ | Arcade games, interactive stories, media shelf, puzzles |
| `coffee-brew` | Coffee & Fermentation | ☕ | Espresso ratios, pour-over extraction, kombucha, brewing |
| `garden` | Home & Garden | 🌿 | Soil amendments, plant spacing, sun angle, compost ratios |
| `dev-tools` | Dev & Design | 🛠️ | Color/gamut tools, art layout composers, decision helpers |
| `color-vision` | Color & Vision | 👁️ | Acuity thresholds, chromatic memory, multi-spectrum radar tests |

New categories can be added whenever a personal need warrants it by updating `registry.json` and the category pills in `/index.html`.

---

## 4. Catalog Synchronization Invariant (Adding a Micro-App)

Whenever an agent or contributor adds a new micro-app, keep the **4-way synchronization** intact (treat any discrepancy as a bug):

1. **Standalone Directory:** Create `/[tool-slug]/index.html` (linking `/assets/styles.css` and/or a bespoke `app.css`).
2. **Registry Entry:** Append the tool object to `registry.json` under `"tools"`.
3. **Static Catalog Hub Card:** In `/index.html`, add the `<a ... class="tool-card ...">` card inside `#toolsGrid` between `<!-- TOOLS_GRID_START -->` and `<!-- TOOLS_GRID_END -->`.
4. **Sitemap Entry:** In `sitemap.xml`, add the `<url>` block pointing to `https://spinfoundry.pages.dev/[tool-slug]/`.

Also update the **Live Apps** table in `README.md` so the documentation stays aligned with `registry.json`.

### `registry.json` Tool Schema

```json
{
  "id": "tool-slug-name",
  "title": "Clear, Specific App Title",
  "description": "Crisp 1-2 sentence description highlighting the specific problem solved.",
  "category": "category-slug",
  "path": "/tool-slug-name/",
  "dateAdded": "YYYY-MM-DD"
}
```

---

## 5. CSS Compilation & Optional Backend Protocol

### Tailwind CSS Compilation
When new Tailwind utility classes are introduced in `/index.html` or any tool subfolder, recompile `/assets/styles.css`. If a new app puts Tailwind utility classes inside `.js` files, verify its glob is included in `tailwind.config.js`.

```powershell
# Using standalone tailwindcss executable:
tailwindcss.exe -i ./assets/input.css -o ./assets/styles.css --minify

# Or if Node/npx is available:
npx tailwindcss -i ./assets/input.css -o ./assets/styles.css --minify
```

### Cloudflare D1 Schema Updates
For apps using Cloudflare D1 storage, declare tables in `functions/api/schema.sql` and apply them via Wrangler:

```powershell
npx wrangler d1 execute <DB_NAME> --file=functions/api/schema.sql
```

---

## 6. Micro-App Standards

Every new or refactored micro-app should implement:

* **Hub Navigation:** A clean link back to the SpinFoundry Hub (`← SpinFoundry Hub`), either in the top header or inside the app's settings/menu for full-screen PWAs.
* **Clean Metadata & Optional PWA Installability:** Accurate `<title>`, `description`, and viewport tags. Daily mobile apps should consider adding `manifest.json`, icons, and `sw.js` for installability and offline use. Heavy SEO boilerplate, OpenGraph walls, and editorial SEO articles are **not** required.
* **Local-First Persistence & Data Ownership:** Automatic persistence via `localStorage` or IndexedDB (using app-scoped keys such as `spinfoundry_[tool-slug]`), plus optional Cloudflare D1 sync with PIN authentication (`functions/_shared/pin-auth.js`). Provide practical export/backup actions (JSON, CSV, text, PNG, or PDF) where user data is created or configured.
* **Zero Commercial Noise (Strict Rule):** Never add affiliate recommendation modules, monetization blocks, ads, analytics trackers, or SEO filler text.
* **Mobile-First / Context-First Responsiveness:** Fully usable from 360px mobile screens up to desktop displays, optimized for the actual device and setting where the app is used.
* **Optional Unit Tests:** For complex calculation or state engines (like `mon-carnet-muscu`), keep lightweight standalone unit tests (e.g., `tests/unit.test.mjs`) to guard core logic.
