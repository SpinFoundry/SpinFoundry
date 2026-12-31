# SpinFoundry ⚡

> **Personal Platform of Hyper-Specific, Zero-Build Utility Micro-Apps.**  
> Hosted on [Cloudflare Pages](https://spinfoundry.pages.dev) via GitHub [`SpinFoundry/SpinFoundry`](https://github.com/SpinFoundry/SpinFoundry).

---

## 🎯 Philosophy

SpinFoundry is my personal toolbox: a collection of hyper-specific micro-apps crafted for real daily needs, hobbies, and household workflows.

* **Audience of One (No Bloat, No Noise):** Every app solves a concrete, personal problem the exact way I want it solved. No ads, no affiliate links, no SEO filler, no analytics trackers, and no generic SaaS compromises.
* **Zero-Build Vanilla Stack:** Pure HTML5, CSS3, and ES6+ JavaScript (inline or modular ES modules). No React, no Vue, no client-side bundler runtime. Styling uses precompiled, minified Tailwind CSS (`/assets/styles.css`) and/or bespoke per-app stylesheets tailored to the app's context.
* **Local-First & PWA-Ready:** Apps persist state directly in the browser (`localStorage`, IndexedDB, offline Service Workers). When cross-device sync, household sharing, or external metadata is useful, lightweight **Cloudflare Pages Functions** and **Cloudflare D1 SQLite** (protected by a shared household PIN) step in — alongside opt-in, user-keyed AI helpers where relevant.
* **Deterministic Core Logic & Data Ownership:** Calculations, timers, scoring, layouts, and trackers execute deterministically in browser JavaScript. Optional AI features stay strictly assistive. User data belongs to the user, with practical export and backup formats (JSON, CSV, text, PNG, PDF).

---

## 📂 Repository Structure

```text
/
├── index.html                  # Main Catalog Hub (directory with search & category filters)
├── README.md                   # Project overview and app catalog
├── registry.json               # Single source of truth for all apps and categories
├── sitemap.xml                 # URL index — kept synced with registry.json
├── AGENTS.md                   # System memory & agent operating rules
├── tailwind.config.js          # Tailwind CLI configuration
├── assets/
│   ├── input.css               # Tailwind source directives
│   └── styles.css              # Compiled, purged, minified static CSS
├── functions/                  # Optional Cloudflare Pages Functions backend
│   ├── _shared/
│   │   └── pin-auth.js         # Shared household PIN auth helper
│   └── api/
│       ├── schema.sql          # Cloudflare D1 SQLite schema
│       └── *.js                # D1 CRUD, metadata proxies, opt-in AI helpers
└── [app-slug]/                 # Isolated micro-app folder
    ├── index.html              # App entry point
    ├── app.css / app.js / js/  # Optional bespoke styles & modular JS
    ├── manifest.json / sw.js   # Optional PWA manifest & offline service worker
    └── tests/                  # Optional unit tests
```

---

## 🛠️ Live Apps

| App | Category | URL | Description |
| :--- | :--- | :--- | :--- |
| **Color Vision & Acuity Test** | 👁️ Color & Vision | [`/color-acuity-test/`](https://spinfoundry.pages.dev/color-acuity-test/) | 30-level progressive color discrimination test measuring minimum perceptible HSL delta. |
| **Color Vision & Acuity Test II (Radar)** | 👁️ Color & Vision | [`/color-acuity-test-2/`](https://spinfoundry.pages.dev/color-acuity-test-2/) | Sequential color discrimination across 6 primary/secondary channels with radar profiling. |
| **Color Memory & Matching Test** | 👁️ Color & Vision | [`/color-matching-test/`](https://spinfoundry.pages.dev/color-matching-test/) | 5-round color recall test on an interactive hue/saturation/lightness wheel. |
| **Vector Defense: 2D TD Deckbuilder** | 🕹️ Mini-Games & Puzzles | [`/vector-td-deckbuilder/`](https://spinfoundry.pages.dev/vector-td-deckbuilder/) | Retro vector arcade tower defense deckbuilder inspired by 1970s Asteroids. |
| **Gamut Masking Tool** | 🛠️ Dev & Design | [`/gamut-masking-tool/`](https://spinfoundry.pages.dev/gamut-masking-tool/) | Geometric color masks over an OKLCH wheel with perceptual luminance preservation. |
| **Binary Decision Tournament** | 🛠️ Dev & Design | [`/binary-decision-tournament/`](https://spinfoundry.pages.dev/binary-decision-tournament/) | Rapid 1v1 pairwise duels to pick a #1 priority or fully sort a list. |
| **MonPlanningRepas** | 🥗 Nutrition & Kitchen | [`/mon-planning-repas/`](https://spinfoundry.pages.dev/mon-planning-repas/) | Recipe book and balanced weekly meal planner (14 slots) with slot locking and D1 sync. |
| **MonCarnetMuscu** | 📏 Measures & Conversions | [`/mon-carnet-muscu/`](https://spinfoundry.pages.dev/mon-carnet-muscu/) | Minimalist A/B strength training PWA with double progression, rest timer, stats, and D1 sync. |
| **Papa Raconte** | 🕹️ Mini-Games & Puzzles | [`/papa-raconte/`](https://spinfoundry.pages.dev/papa-raconte/) | Illustrated bedtime audio books recorded page by page with synced Kid Mode playback. |
| **Polyptyque Modulaire** | 🛠️ Dev & Design | [`/polyptyque-modulaire/`](https://spinfoundry.pages.dev/polyptyque-modulaire/) | Modular wood-panel painting composer with window-grid preview and 1:1 PNG/PDF exports. |
| **MyMediaShelf** | 🕹️ Mini-Games & Puzzles | [`/ma-mediatheque/`](https://spinfoundry.pages.dev/ma-mediatheque/) | Personal media tracker & diary for movies, series, anime, books, and games with D1 sync. |
| **La Boîte à Jeux** | 🕹️ Mini-Games & Puzzles | [`/boite-a-jeux/`](https://spinfoundry.pages.dev/boite-a-jeux/) | Landscape toddler PWA (age 3–4) with 4 games: Écho Musical, Station de Lavage & Réparation (11 vehicles with construction trucks, randomized order & colors), Le Goûter de Pic (36 rounds), and Cache-Cache au Jardin (24 pixel-exact occlusion rounds). |
| **L'Atelier des Sons (Céline Alvarez)** | 🕹️ Mini-Games & Puzzles | [`/atelier-alvarez/`](https://spinfoundry.pages.dev/atelier-alvarez/) | Landscape Montessori reading PWA (age 3+) with 3 progressive modules and Céline Alvarez color coding (red vowels, blue consonants, green digraphs, grey silent letters). |

---

## 🚀 Adding a New App

SpinFoundry keeps a **4-way synchronization** invariant for every app:

1. Create an isolated folder `/[app-slug]/index.html` (linking `/assets/styles.css` and/or a bespoke `app.css`).
2. Add the app entry to `registry.json`.
3. Add its card in `/index.html` inside `#toolsGrid` between `<!-- TOOLS_GRID_START -->` and `<!-- TOOLS_GRID_END -->`.
4. Add its canonical URL to `sitemap.xml` (and add a row to the table above).
5. Recompile Tailwind CSS if new utility classes were introduced:
   ```powershell
   tailwindcss -i ./assets/input.css -o ./assets/styles.css --minify
   ```
6. If the app uses Cloudflare D1 storage, update and apply the schema:
   ```powershell
   npx wrangler d1 execute <DB_NAME> --file=functions/api/schema.sql
   ```

For detailed conventions and architecture rules, refer to [AGENTS.md](./AGENTS.md).

---

## 📄 License

MIT © 2026 SpinFoundry
