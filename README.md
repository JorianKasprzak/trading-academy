# Trading Academy

A client-only trading school. The Trading Floor is a BTC simulator: long and short, market and limit orders, isolated leverage, stops and targets on the chart. Drills and scenarios run inside that simulator. Nothing here sends an order or talks to an exchange.

Educational simulation. Not financial advice.

## Stack

Vite, React, TypeScript. The engine is integer cents and satoshis, ported from the project-alpha prototype: 5 bps fees, 2 bps adverse spread, stop and target fills, risk-based size. Progress stays in `localStorage`.

Market candles come from `SeededMarketProvider`. Dates on a scenario are hidden metadata so a licensed series can replace the generator later. Prices are scaled. Do not bundle exchange history.

## Scripts

```bash
npm ci
npm test
npm run dev
npm run build
npm run preview
npm run test:e2e
```

The dev server and the production build use base path `/trading-academy/` (GitHub Pages project site). Open `http://127.0.0.1:5173/trading-academy/`.

`npm run test:e2e` expects a build already in `dist/` (`npm run build` first). Playwright serves `vite preview`.

## Pages

`.github/workflows/pages.yml` runs the unit tests, builds, and deploys `dist/` with `upload-pages-artifact` and `deploy-pages` on pushes to `main`.

## Scope

Trading Floor on seeded BTC-like candles, drills S1–S5, 12 scenarios, and the 44-level career from the project-alpha prototype. Dutch interface, English trading terms. Scenarios still require a plan ticket before the fill and score 100 points (risk 30, plan 25, execution 15, review 15, outcome 15). Outcome is compared with random entries that use the same stop distance and size.

Career XP uses those same weights. Process (risk set before entry, stop, size inside the risk limit, journal) pays the level's base rate. PnL only fills the outcome slice and cannot outweigh process. The Trading Floor stays open: short unlocks at level 5, 2× at level 7, limit orders at level 10, and 5× at level 12. Progress is `localStorage` key `trading-academy.v2`. A v1 save keeps its drills and scenarios; it does not invent XP.
