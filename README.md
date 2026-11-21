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
- **Structured Data & i18n:** Schema.org Microdata (`FinancialService`, `FinancialProduct`, `TransferAction`) + `data-i18n*` attributes
- **Responsive Media:** `<picture>` with WebP `srcset` and PNG/SVG fallbacks
- **Linting:** ESLint 9 (Flat Config)

## Getting Started
```bash
npm install
npm run dev
```
