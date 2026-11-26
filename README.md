# SolidBank — Personal Neobank Client Cabinet

Course project for **Web Technologies & Web Design** (KPI, IASA).

## Overview
SolidBank is a responsive personal neobank client cabinet built progressively across four laboratory works:
1. **Lab 1 (Figma Design System):** Light & Dark 60-30-10 palettes, Inter typography scale, component library with interactive states, 12-col Desktop & 4-col Mobile grids.
2. **Lab 2 (Semantic HTML & Templating):** Four accessible semantic pages (`index.html`, `transactions.html`, `transfers.html`, `settings.html`), build-time EJS partials, responsive `<picture>` / WebP `srcset` media, `schema.org` Microdata, and `data-i18n*` preparation.
3. **Lab 3 (SCSS 7-1 & Adaptive Layout):** Complete 7-1 architecture with modern `@use`/`@forward`, BEM (`sb-*`), custom functions & mixins, bonus 4/12-column grid mixins with gutters, 3 breakpoints (`360px`, `768px`, `1280px+`), Light/Dark themes (`prefers-color-scheme`), `@each` utilities, CSS animations (`prefers-reduced-motion`), and `@media print` receipt styles.
4. **Lab 4 (Vanilla JS Interactivity & REST API):** ES modules, class-based architecture (`TransactionService`, `CardService`, `SettingsService`, `ListView`, `Paginator`, `ReceiptView`, `HashRouter`, `CacheManager`, `ThemeManager`, `Store`), `axios`, `dayjs`, `json-server`, TTL caching, debounced search, filters, sorting, URL state sync, validated forms, and Optimistic UI with rollback.

## Pages & Implemented Features
- **Dashboard (`index.html`)** — Dual-tier bank cards (Black Platinum USD & White World EUR), card switcher/carousel, Cashback & Savings Jar with optimistic withdrawal to card, quick actions, 4 recent transactions linked to receipt routes, and dynamically computed monthly spending analytics.
- **Transactions (`transactions.html`)** — Full operations history (28 seeded records) with debounced search (merchant, MCC, amount), type pills (`All`, `Income`, `Expenses`, `Starred`) with live counters, category filter, sorting (`Newest`, `Oldest`, `Highest/Lowest Amount`), server-driven pagination (`X-Total-Count`), `#/item/:id` receipt inspector, `Repeat Payment`, PDF print, and Optimistic UI transaction starring with error rollback.
- **Transfers (`transfers.html`)** — Card-to-card & UA IBAN transfer form with HTML5 + custom validation (daily limit, balance, frozen card check), `localStorage` draft & reusable transfer templates, recent recipients quick-pick, and `POST /api/transactions` + `PATCH /api/cards/:id` balance update.
- **Settings (`settings.html`)** — `System` / `Light` / `Dark` appearance switcher, personal profile form, daily internet limit & Dynamic CVV controls, optimistic `Freeze / Unfreeze Card` toggle with rollback, and semantic Account Tariffs schedule table.

## Quick Start
```bash
npm install
npm run dev
```
- **App (Vite):** http://localhost:5173
- **Mock REST API (`json-server`):** http://localhost:5174

### Available Scripts
- `npm run dev` — starts Vite dev server and `json-server` concurrently
- `npm run dev:client` — starts Vite dev server only
- `npm run api` — starts `json-server --watch api/db.json --routes api/routes.json --port 5174`
- `npm run lint` — runs ESLint 9 flat config check across the repository
- `npm run build` — runs `npm run lint` followed by `vite build` (outputs to `dist/`)
- `npm run preview` — previews the production build locally on port `4173`

See [api/API_MAP.md](./api/API_MAP.md) for the complete REST endpoint reference.

## Project Structure
```
api/
  db.json            # Seeded SolidBank cards, 28 transactions, cashback, recipients, settings
  routes.json        # Wildcard /api/* -> /sb_* rewrite rules
  API_MAP.md         # REST endpoint documentation
public/
  assets/
    logo.svg         # SolidBank Monumental Columns brand mark
    images/          # Responsive WebP (1x/2x, 360w/720w, 480w/960w) + PNG fallbacks
src/
  partials/          # EJS templates (_head, _sidebar, _topbar, _footer, _bank-card, _transaction-item)
  styles/            # SCSS 7-1 architecture
    abstracts/       # _variables.scss, _functions.scss, _mixins.scss, _index.scss
    vendors/         # _fonts.scss (Inter)
    themes/          # _light.scss, _dark.scss
    base/            # _reset, _typography, _utilities, _animations, _print
    layout/          # _grid, _shell, _sidebar, _header, _footer
    components/      # _button, _input, _badge, _card, _bank-card, _transaction, _receipt, _pagination, _table, _feedback
    pages/           # _dashboard, _transactions, _transfers, _settings
    main.scss
  js/
    api/             # http.js (axios), endpoints.js, transactionService.js, cardService.js, settingsService.js
    core/            # cache.js (TTL), store.js (Pub/Sub), router.js (HashRouter), theme.js, utils.js (dayjs)
    components/      # listView.js, paginator.js, receiptView.js
    pages/           # dashboardPage.js, transactionsPage.js, transfersPage.js, settingsPage.js
    main.js
index.html
transactions.html
transfers.html
settings.html
vite.config.js
eslint.config.js
```
