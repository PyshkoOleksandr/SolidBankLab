# DEVLOG — SolidBank Personal Cabinet

## Lab 2 — HTML Semantics & Templating (Nov 20–21, 2026)
- Configured Vite multi-page bundler (`index.html`, `transactions.html`, `transfers.html`, `settings.html`) with ESLint 9 flat config.
- Generated responsive WebP + PNG fallback images (`1x`/`2x`, `360w`/`720w`, `480w`/`960w`) and added Monumental Columns SVG brand mark.
- Integrated custom build-time EJS plugin in `vite.config.js` and extracted reusable partials (`_head`, `_sidebar`, `_topbar`, `_footer`, `_bank-card`, `_transaction-item`).
- Implemented semantic HTML5 structure (`header`, `nav`, `main`, `section`, `article`, `aside`, `footer`, `table`, `form`, `fieldset`, `legend`) with BEM `sb-*` classes and zero inline styles.
- Added `schema.org` Microdata (`FinancialService`, `FinancialProduct`, `TransferAction`, `MonetaryAmount`) and `data-i18n*` attributes across all pages.
