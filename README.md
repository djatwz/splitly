# Splitly

**Split group expenses, minus the awkward math.**

Splitly is a small, fast web app for sharing costs on trips, with roommates or at dinner.
Add what each person paid, and Splitly tells you who owes whom and the fewest payments
needed to settle up. No accounts, no backend: everything stays in your browser.

**Live demo:** https://djatwz.github.io/splitly/

## Features

- **Multiple groups** ("Trip to Cartagena", "Apartment"), each with its own members and currency
  (COP, USD, EUR, MXN), formatted with `Intl.NumberFormat` (COP without decimals).
- **Expenses** with description, amount, payer, date and category (food, transport, lodging, fun, other).
- **Flexible splits:** equally, by exact amounts, or by percentages, with live "left to assign"
  feedback and clear validation messages.
- **Balances** per member with a diverging bar chart (green = gets money back, red = owes).
- **Settle up** with the fewest transfers (greedy largest-creditor / largest-debtor matching);
  mark a payment as done and it is recorded as a settlement.
- **Share** a clean plain-text summary ready to paste into WhatsApp (Clipboard API with fallback).
- **Stats:** total spent, a hand-rolled SVG donut by category, and spend per person.
- **Export / import** any group as a JSON file.
- **Example group** on first run (clearly labelled, one tap to clear) so the app never opens empty.
- **English / Spanish**, detected from the browser and remembered.
- **Light / dark theme**, following the system until you choose.
- **Mobile-first and accessible:** labelled controls, visible focus, keyboard-navigable tabs and dialogs,
  `prefers-reduced-motion` respected.

## Tech stack

- React 18 + TypeScript (strict)
- Vite 5
- Tailwind CSS 3
- Vitest for unit tests
- No chart or UI libraries; icons and charts are inline SVG

All money is stored as **integer minor units** (cents, or whole pesos for COP) to avoid
floating-point errors. The split math, balances and settle-up algorithm are pure functions in
[`src/lib/`](src/lib) with unit tests.

## Getting started

Requires Node 18+.

```bash
npm i           # install dependencies
npm run dev     # start the dev server
npm test        # run unit tests
npm run build   # type-check and build to dist/
```

The app is built with `base: '/splitly/'` for GitHub Pages.

## Project structure

```
src/
  lib/          pure logic: money parsing/formatting, splits, settle-up, i18n, import/export
  state/        app preferences (language, theme, toasts) and the group store
  components/   UI components
```

## Author

Julian Tellez

## License

[MIT](LICENSE)
