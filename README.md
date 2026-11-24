# SolidBank — Personal Neobank Client Cabinet

Course project for **Web Technologies & Web Design** (KPI, IASA).

## Overview
SolidBank is a responsive personal neobank client cabinet built progressively across four laboratory works (Figma Design System -> Semantic HTML -> SCSS 7-1 & Adaptive Layout -> Vanilla JS Interactivity & REST API).

## Pages
- **Dashboard (`index.html`)** — Account overview, dual-tier bank cards (Black Platinum USD & White World EUR), Cashback & Savings Jar, quick actions, recent transactions, and monthly spending analytics.
- **Transactions (`transactions.html`)** — Full operations history with search (merchant, MCC, amount), category/type filters, sorting, pagination, and interactive receipt inspector.
- **Transfers (`transfers.html`)** — Card-to-card & IBAN money transfer form with live validation, daily limit checks, and recent recipients.
- **Settings (`settings.html`)** — System/Light/Dark appearance settings, personal details, daily internet payment limits, and card security controls.

## Tech Stack
- **Bundler:** Vite (Multi-Page Application, no TypeScript)
- **Templating:** EJS (build-time partials in `src/partials/`)
- **Styling:** SCSS 7-1 Architecture (`src/styles/`), BEM (`sb-*`), Light & Dark themes (`prefers-color-scheme`), 3 responsive breakpoints (`360px`, `768px`, `1280px+`), custom 4/12-col grid mixins, animations, utilities & print styles
- **Structured Data & i18n:** Schema.org Microdata (`FinancialService`, `FinancialProduct`, `TransferAction`) + `data-i18n*` attributes
- **Responsive Media:** `<picture>` with WebP `srcset` and PNG/SVG fallbacks
- **Linting:** ESLint 9 (Flat Config)

## Styles Architecture (SCSS 7-1)
```
src/styles/
  abstracts/   # _variables.scss, _functions.scss, _mixins.scss, _index.scss
  vendors/     # _fonts.scss (Inter)
  themes/      # _light.scss, _dark.scss
  base/        # _reset.scss, _typography.scss, _utilities.scss, _animations.scss, _print.scss
  layout/      # _grid.scss, _shell.scss, _sidebar.scss, _header.scss, _footer.scss
  components/  # _button, _input, _badge, _card, _bank-card, _transaction, _receipt, _pagination, _table, _feedback
  pages/       # _dashboard, _transactions, _transfers, _settings
  main.scss
```

## Getting Started
```bash
npm install
npm run dev
```
