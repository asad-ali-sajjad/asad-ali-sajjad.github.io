# Asad Ali Sajjad — Developer Portfolio

[![Live Portfolio](https://img.shields.io/badge/Live_Site-asad--ali--sajjad.me-5b3df5?style=for-the-badge)](https://asad-ali-sajjad.me/)
[![GitHub Pages](https://img.shields.io/badge/GitHub_Pages-Deployed-3ed6a8?style=for-the-badge&logo=github&logoColor=17133d)](https://asad-ali-sajjad.github.io/)
[![Zero Dependencies](https://img.shields.io/badge/Runtime-Zero_Dependencies-ffca3a?style=for-the-badge)](#architecture)

Personal developer portfolio showcasing full-stack web applications, applied AI/computer vision systems, and database/C++ engineering projects. Built with zero external runtime frameworks using semantic HTML5, modular CSS3, vanilla ES2022+ modules, and an automated GitHub metadata sync pipeline.

---

## Highlights & Interactive Features

* **Tactile Pastel Design System (Day & Night):** Full Light and Dark theme support with persistent `localStorage` state and View Transitions API circular reveal.
* **Interactive Hero Card Deck:** Draggable, swipeable 3D stacked showcase of flagship projects paired with live GitHub repository telemetry.
* **Selected Work & Deep-Dive Modals:** Category filtering (`All`, `AI & ML`, `Full-Stack Web`, `Systems & SQL`), instant search, 3D pointer-tilt cards, procedural cover illustrations, and native `<dialog>` case-study modals.
* **Interactive Guardrail Lab:** Live browser simulations demonstrating a 65% AI confidence abstention gate, a PostgreSQL partial-unique-index (`uniq_active_slot`) race-condition booking lock, and an animated Binary Search Tree (`BST`) insertion visualizer.
* **Proportional Language Bar & Toolbox:** Byte-weighted GitHub language distribution bar and interactive skill chips cross-linked to projects.
* **Full Repository Directory & Command Palette:** Filterable, sortable directory of all public GitHub repositories plus keyboard quick-search (`Ctrl+K` / `Cmd+K` or `/`).
* **Smart Custom 404 Page (`404.html`):** Route-aware error page that detects keywords in mistyped URLs and suggests matching portfolio sections or projects.

---

## Architecture

The repository uses a **two-layer decoupled static architecture** so automated GitHub data updates never overwrite custom UI styling:

1. **Automated Data Layer (`scripts/sync_github.py` → `js/data/portfolio-data.js`):**
   * Fetches repository metadata, language byte breakdowns, and README highlights into `data/github-profile.json`.
   * Merges editorial curation rules (featured ordering, badges, category overrides, and live demo URLs) from `data/portfolio-config.json`.
   * Compiles a browser-importable ES module (`js/data/portfolio-data.js`) exporting `CONTACT_EMAIL`, `PROFILE_META`, `TECH_SUMMARY`, `ROLES`, `PROJECTS`, and `ALL_REPOS`.
2. **Runtime Presentation Layer (`index.html`, `css/`, `js/data/ui-config.js`, `js/modules/`):**
   * Imports compiled repository records from `js/data/portfolio-data.js` and merges per-slug visual metadata (pastel accent colors, cover art presets, display titles, and workflow steps) from `js/data/ui-config.js`.

---

## Featured Projects

| # | Project | Category | Primary Stack | Links |
| :- | :--- | :--- | :--- | :--- |
| 1 | **MediAI Care** | AI / HealthTech SaaS | Next.js 15, TypeScript, Prisma 6, PostgreSQL, FastAPI | [Live Demo](https://mediai-care-gamma.vercel.app) · [Source](https://github.com/asad-ali-sajjad/mediai-care) |
| 2 | **FloraScan AI** (`plant-disease-diagnostic-system`) | AI / Computer Vision | PyTorch, Torchvision, Streamlit, Python | [Live Demo](https://florascan-ai.vercel.app) · [Source](https://github.com/asad-ali-sajjad/plant-disease-diagnostic-system) |
| 3 | **ReviseLoop** | Full-Stack Web / EdTech | Vanilla JS (ES6+), HTML5, CSS3, Web Storage API | [Live Demo](https://asad-ali-sajjad.me/reviseloop/) · [Source](https://github.com/asad-ali-sajjad/reviseloop) |
| 4 | **Clinic Appointment System** | Full-Stack Web / HealthTech | PHP 8, MySQL 8, Bootstrap 5, PHPMailer | [Source](https://github.com/asad-ali-sajjad/clinic-appointment-system) |
| 5 | **Bank Management System** | Systems / Algorithms | C++17, Custom Linked List, BST, Stack | [Source](https://github.com/asad-ali-sajjad/bank-management-system) |
| 6 | **JSON Reader** | Systems / Developer Tools | Vanilla JavaScript, CSS3, HTML5 | [Live Demo](https://asad-ali-sajjad.me/json-reader/) · [Source](https://github.com/asad-ali-sajjad/json-reader) |
| 7 | **Library Management System (SQL)** | Systems / Database Engineering | MS SQL Server, T-SQL, Views, Stored Procedures, Triggers | [Source](https://github.com/asad-ali-sajjad/library-management-system-sql) |
| 8 | **Glimpse** | Full-Stack Web / Social | Next.js (App Router), React, Supabase, Tailwind CSS | [Live Demo](https://glimpse-tawny.vercel.app) · [Source](https://github.com/asad-ali-sajjad/glimpse) |
| 9 | **Business Nexus Frontend** | Full-Stack Web / FinTech | React, Vite, Tailwind CSS, Socket.IO Client | [Live Demo](https://business-nexus-phi.vercel.app) · [Source](https://github.com/asad-ali-sajjad/business-nexus-frontend) |
| 10 | **Business Nexus Backend** | Full-Stack Web / REST API | Node.js, Express.js, MongoDB (Mongoose), Socket.IO | [Source](https://github.com/asad-ali-sajjad/business-nexus-backend) |

---

## Project Structure

Tracked repository layout (excluding gitignored local folders such as `data/individual-repos/`, `docs/`, `.env`, and `.vscode/`):

```text
asad-ali-sajjad.github.io/
├── .github/
│   └── workflows/
│       └── sync-portfolio.yml        # Scheduled GitHub Actions portfolio data sync
├── css/
│   ├── base.css                      # Design tokens (Day/Night themes), resets & base typography
│   └── components.css                # Component styles, cover art & consolidated @media rules
├── data/
│   ├── github-profile.json           # Master GitHub profile & repository snapshot
│   └── portfolio-config.json         # Editorial curation (featured order, badges, demo URLs)
├── js/
│   ├── data/
│   │   ├── portfolio-data.js         # Auto-generated ES module (do not edit manually)
│   │   └── ui-config.js              # Visual presentation metadata & fallback rules
│   ├── modules/
│   │   ├── animations.js             # Hero hydration, stat counters & scroll-reveal observer
│   │   ├── command-palette.js        # Keyboard quick search (Ctrl+K / Cmd+K & '/')
│   │   ├── contact.js                # One-click email copy & mailto composer
│   │   ├── cover-art.js              # Procedural CSS/SVG project cover illustrations
│   │   ├── deck.js                   # Interactive draggable hero card stack
│   │   ├── lab.js                    # Interactive Guardrail Lab simulations
│   │   ├── navigation.js             # Scroll progress, scroll-spy & opposite-scroll mobile dock
│   │   ├── projects.js               # Filterable project grid, 3D tilt & detail modal
│   │   ├── repos.js                  # Searchable & filterable all-repositories directory
│   │   ├── theme.js                  # Day/Night theme switcher with View Transitions
│   │   └── toolkit.js                # Proportional language bar & interactive skill chips
│   ├── utils/
│   │   └── dom.js                    # Shared DOM, formatting & clipboard utilities
│   └── main.js                       # Application entry point & module initializer
├── scripts/
│   └── sync_github.py                # GitHub API fetcher & ES module compiler
├── .gitignore                        # Git ignore rules
├── 404.html                          # Custom route-aware 404 page
├── CNAME                             # Custom domain configuration (asad-ali-sajjad.me)
├── generate_tree.py                  # Automated STRUCTURE.md tree generator
├── index.html                        # Main portfolio entry document
├── README.md                         # Project documentation
└── STRUCTURE.md                      # Auto-generated directory tree
```

---

## Local Development & Sync Workflow

Because the site uses native ES modules (`<script type="module">`), serve the root directory over a local HTTP server rather than opening `index.html` via `file://`:

```bash
# Clone the repository
git clone [https://github.com/asad-ali-sajjad/asad-ali-sajjad.github.io.git](https://github.com/asad-ali-sajjad/asad-ali-sajjad.github.io.git)
cd asad-ali-sajjad.github.io

# Serve locally on http://localhost:8080
python -m http.server 8080
```

### Updating Portfolio Data

```bash
# 1. Fetch latest GitHub repositories/stats and regenerate js/data/portfolio-data.js
python scripts/sync_github.py

# 2. Re-compile js/data/portfolio-data.js offline after editing data/portfolio-config.json
python scripts/sync_github.py --offline

# 3. Regenerate STRUCTURE.md after adding or removing tracked files
python generate_tree.py
```

---

## Contact

* **Portfolio:** [asad-ali-sajjad.me](https://asad-ali-sajjad.me/)
* **GitHub:** [@asad-ali-sajjad](https://github.com/asad-ali-sajjad)
* **LinkedIn:** [linkedin.com/in/asad-ali-sajjad](https://www.linkedin.com/in/asad-ali-sajjad)
* **Email:** [imasad789@gmail.com](mailto:imasad789@gmail.com)