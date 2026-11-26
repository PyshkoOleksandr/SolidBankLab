# DEVLOG — SolidBank Personal Cabinet

## Lab 2 — HTML Semantics & Templating (Nov 20–21, 2026)
- Configured Vite multi-page bundler (`index.html`, `transactions.html`, `transfers.html`, `settings.html`) with ESLint 9 flat config.
- Generated responsive WebP + PNG fallback images (`1x`/`2x`, `360w`/`720w`, `480w`/`960w`) and added Monumental Columns SVG brand mark.
- Integrated custom build-time EJS plugin in `vite.config.js` and extracted reusable partials (`_head`, `_sidebar`, `_topbar`, `_footer`, `_bank-card`, `_transaction-item`).
- Implemented semantic HTML5 structure (`header`, `nav`, `main`, `section`, `article`, `aside`, `footer`, `table`, `form`, `fieldset`, `legend`) with BEM `sb-*` classes and zero inline styles.
- Added `schema.org` Microdata (`FinancialService`, `FinancialProduct`, `TransferAction`, `MonetaryAmount`) and `data-i18n*` attributes across all pages.

## Lab 3 — SCSS 7-1 Architecture & Responsive Styling (Nov 23–24, 2026)
- Implemented full SCSS 7-1 folder architecture (`abstracts`, `vendors`, `themes`, `base`, `layout`, `components`, `pages`) using modern Dart Sass `@use` / `@forward`.
- Ported all Lab 1 Figma tokens (Light & Dark 60/30/10 palettes, Inter typography scale with `tabular-nums`, Gestalt 8pt spatial scale) into `_variables.scss` and CSS Custom Properties (`prefers-color-scheme: dark` + `data-theme`).
- Built reusable SCSS functions (`rem`, `em`, `sb-color-mix`, `space`, `z`) and mixins (`respond`, `flex`, `typography`, `surface-card`, `focus-ring`, `touch-target`, `split-workspace`, plus custom 4/12-column grid mixins `make-container`, `make-row`, `make-col` with gutters).
- Added `@each`-generated spacing utilities, visibility helpers, keyframe animation system (`sb-appear`, `sb-fade-in`, `sb-slide-up`, `prefers-reduced-motion`), and `@media print` receipt styles.
- Deduplicated responsive layout rules into shared mixins; verified zero Sass/ESLint warnings.

## Lab 4 — Vanilla JS Interactivity & REST API (Nov 25–26, 2026)
- Built `api/db.json` with 2 dual-tier bank cards, Cashback Jar, 28 realistic October transactions, 3 saved recipients, and security settings; configured `json-server` on port `5174` with `concurrently`.
- Fixed `json-server` route rewrite in `api/routes.json` using wildcard `"/api/*": "/sb_$1"` after testing revealed exact route mappings dropped query parameters (`_page`, `_limit`, `q`).
- Implemented `axios` HTTP client with interceptors, dual-layer TTL `CacheManager` (in-memory + `localStorage`), Pub/Sub `Store`, `ThemeManager`, and dependency-free `HashRouter` with query-string sync.
- Implemented class-based services (`TransactionService`, `CardService`, `SettingsService`) and UI components (`ListView`, `Paginator`, `ReceiptView`) with event delegation, debounced search, filtering, sorting, and `dayjs` date formatting.
- Added Optimistic UI with snapshot rollback on API error for transaction starring, card freezing, and cashback withdrawal; verified clean `npm run lint` and `npm run build`.
