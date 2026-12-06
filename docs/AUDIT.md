# Audit — project-alpha prototype

Reviewed from the imported source (commit `Import project-alpha prototype unchanged`) and `VALIDATION.md`. The prototype was a Next-style app on vinext, aimed at Cloudflare Workers with D1. Milestone 1 does not extend that shell. It keeps the accounting ideas and replaces the product.

Owner context: Jorian, Belgian crypto prop trader. Product intent: learn to trade by doing (Bitburner-like), Bitcoin first, simulation only, no investment advice.

## Architecture

- **UI:** React 19, Tailwind 4, a large shadcn/base-ui kit, Lightweight Charts. Screens live in `components/game.tsx`, `order-ticket.tsx`, `handbook.tsx`, `market-chart.tsx`, `lesson-coach.tsx`.
- **Host:** `vinext` (Next-compatible Vite) builds a Worker. `wrangler.local.json` binds a D1 database. `app/api/game/route.ts` is the only mutation API.
- **Domain:** pure TypeScript under `domain/`. Trading math does not import React. Career, curriculum, scenarios and drawings sit beside it and `trading.ts` imports career helpers, so the accounting module is not actually standalone.
- **Persistence:** one D1 row per player (`players.id`, JSON `state`, integer `version`). `db/store.ts` does compare-and-swap on `version`. The browser sends an opaque HttpOnly cookie. There is no localStorage path.
- **Market:** `SyntheticMarketProvider` in `domain/market.ts`. One seeded sine-wave BTC price. Candles are windows over that series. Later files (`scenarios.ts`, `scenario-v3.ts`) splice lesson-shaped episodes on top. No exchange connection.

## Data model

Money is integer cents. Quantity is integer satoshis (1e8 = 1 BTC). Notional is `round(qty * price / 1e8)`. Fee is 5 bps (`notional * 5 / 10000`, half-up). Each fill moves 2 bps against the trader (`fillPrice`). Cash starts at 1_000_000 cents ($10,000).

A `Player` holds cash, one `Position` or none, a trade list (capped at 200), XP, career level, completed lesson ids, drawings, and market-stage history. A position stores entry, fee, margin, optional stop and target, leverage (1, 2 or 5) and side (`long` | `short`). `settle` walks unseen ticks (max 3600 per call) and can exit on stop, target, or a fixed 5% isolated-maintenance liquidation. Spot longs with no stop do not need settlement.

Stops fill at the crossed tick’s price after spread, including gaps. They do not fill at the stop price. That matches the tests and is the right teaching model for slippage.

## Game loop

1. Cookie identifies a D1 player. Server clock advances a global tick (`tickAt`: 1 tick per second from `started`).
2. Handbook lesson: multiple-choice check. Correct answers mark the lesson done and award **no** XP.
3. Order ticket: size by wallet percent or by risk percent (`riskQuantity` / `plannedLoss`, fees included). Optional stop and target. Server recomputes size and rejects client prices, XP and levels.
4. One open position. Close is manual, or automatic via `settle` on GET/POST.
5. XP on eligible closes (hold time, minimum notional, cooldown). Level gates force a short at level 5 and leverage at level 7. Mission trade counts sit next to XP. Graduation is level 44 after 42 handbook chapters.

`VALIDATION.md` records domain tests, API integration and a localhost browser pass in September 2026. This audit did not re-host that Worker. The decision below does not depend on another visual pass of the old UI.

## What is solid

- **Integer accounting.** `value`, `fee`, `fillPrice`, `buy`, `close` and `account` are deterministic, do not mutate inputs, and have numeric tests (winning trade +986 cents, losing trade −1013 cents, round-trip at an unchanged mid loses money to spread and fees).
- **Risk sizing.** `riskQuantity` binary-searches a quantity whose estimated loss, including both fees, stays inside the risk budget, and cannot exceed cash. Leverage does not inflate risk when the stop binds first. Tests cover long and short.
- **Protective exits.** Stops and targets fire on the first crossing, survive a bounded offline catch-up, are idempotent after fill, and reject a stop on the wrong side of price.
- **API hygiene.** Zod strict unions, origin checks, idempotency keys, cooldown, and versioned writes. Client cannot set cash or XP.
- **Curriculum mass.** 44 levels and layered lesson copy (simple / example / practice / deeper) already exist if a later course wants source text. Tone is educational, not a broker.

## What is weak

**UX.** The shell is a trading terminal plus a handbook, not a 5–10 minute scenario. Progression is “stay in one endless sine market and grind XP”. Drawings, journal and coach are present, but the next action is often unclear, and a 44-level ladder hides the next skill. There is no plan that must exist before a fill, and no end-of-trade review.

**Pedagogy.** Lessons award nothing and trades award XP, so the incentive is to close trades, not to plan them. `VALIDATION.md` itself says journal text is self-reported and there is no grading of chart work. Several advanced topics (funding, open interest, cross margin, VWAP, partials) are handbook-only while the terminal still pays XP for generic closes. A learner can finish rounds without ever stating invalidation.

**Market realism.** `getLatestPrice` is three sines around $64,200. That is deterministic and fine for a fixture, and it is not a market: no volatility clustering, no fat tails, no trend/range/crash regimes, no volume that means anything. Episode code in `scenario-v3.ts` paints lesson shapes on top, still fully synthetic and still shown as if it were a calendar (`START_TIME` is a real unix date). There is no seam for a licensed historical series. Bundling Kraken or Binance candles would be the wrong fix (licence / non-commercial use). The missing piece is a provider interface and a generator that behaves like BTC without pretending to be a dated print.

**Code quality.** Domain types and tests are the good half. `trading.ts` reaches into career, lessons and drawings, so a spot fill pulls the whole game. `components/ui/*` is a vendored kit (dozens of unused primitives). Career migration, market stages and lesson ids are intertwined; changing one level risks save compatibility. The Worker route is a large switch. Lint debt in the UI kit is called out in `VALIDATION.md`.

**Tests.** Domain tests are the real suite (accounting, protection, progression, scenarios) and they pin numbers. They do not cover a learner completing one scenario in a browser as the product loop. API tests need a local D1/Worker and a 19-second wall-clock career test. There is no test that a static bundle can boot, and no test of “plan, then replay, then score”.

## Cloudflare-specific dependencies

| Piece | Tied to Cloudflare? |
| --- | --- |
| D1 + Drizzle migrations + `wrangler` | Yes. Player state, CAS, local `db:local`. |
| `vinext` build output consumed by `wrangler dev` | Yes for the documented production path. |
| `@cloudflare/vite-plugin`, workers types | Yes. |
| HttpOnly cookie + `app/api/game` | Needs a server. Any host works; the code assumes a Worker. |
| Domain math, chart, React UI | No. |

There is no R2, KV, Durable Object or Workers AI usage. The hard dependency is D1-shaped persistence and a long-lived server clock (`tickAt` uses `Date.now()`).

## Deploy options

**(a) Static / client-only (GitHub Pages) + localStorage.** Not this codebase as it stands. Every action posts to `/api/game`, ticks come from the server clock, and saves are D1 rows. A Pages build of the Worker bundle would have no API. Making it static means deleting the host: engine in the client, seeded market so replay does not need a clock, saves in `localStorage`. That matches “no real money, one learner, one browser” and is the right M1 host. Cost: no shared classroom roster, saves stay on the device, and a cheat can edit `localStorage`. Acceptable while nothing is certified or paid.

**(b) Cloudflare Workers + D1.** This is what the prototype already is. It is the right place for accounts, anti-cheat, and a later cohort. It is the wrong place to discover the lesson loop: every playtest needs a Worker and a database, and GitHub Pages cannot run it. Keep the option for a later account milestone. Do not block M1 on it.

**(c) Vercel.** vinext is Next-shaped, but the app is written against D1 and wrangler, not Vercel Postgres or serverless functions. A port is possible and buys nothing over (b) for this product. Vercel does not host the static M1 any better than Pages once the server is gone. Skip Vercel unless a future dashboard needs it.

## Recommendation

Rebuild. Do not evolve the vinext + D1 app into M1.

Keep, by porting and re-testing: integer cents/satoshis, 5 bps fee, 2 bps adverse spread, `buy` / `close` / `account`, stop and target execution with gap fills, and `riskQuantity` / `plannedLoss`.

Drop for M1: D1, the Worker route, server ticks, XP for closes, the 44-level career, shorts, leverage and liquidation. Those are M2+ (accounts, then perpetuals with margin, liquidation and funding).

Stack: Vite, React, TypeScript, vitest, Playwright. `base` `/trading-academy/` for GitHub Pages. `MarketDataProvider` plus a seeded regime generator (trend, range, crash, chop, clustered vol, fat tails). Calendar dates stay in scenario metadata and never on the chart; prices are scaled so a later licensed series can replace the generator without a UI rewrite. Progress in `localStorage`. Scoring replaces XP.

Ten-line recommendation:

1. Rebuild as a static Vite + React + TypeScript client. Do not extend vinext, D1 or the 44-level career.
2. Port the integer accounting, fees, spread, stop/target fills and risk sizing, and keep numeric tests on those functions.
3. Put a `MarketDataProvider` in front of candles. Ship a seeded BTC-like generator only. Do not vendor exchange history.
4. Hide dates and scale prices so a licensed series can replace the generator later.
5. One loop: scenario, plan (direction, entry, mandatory stop, target, size from % risk), candle replay, auto-review, coach, unlock.
6. Score each trade out of 100 (risk 30, plan 25, execution 15, review 15, outcome 15). Outcome is versus random entries with the same stop and size. Show R. No XP per trade.
7. M1 content: BTC spot, 12 scenarios, drills S1–S5, Dutch chrome, English trading terms, a fixed education disclaimer.
8. Host on GitHub Pages (`upload-pages-artifact` + `deploy-pages`), base path `/trading-academy/`, saves in `localStorage`.
9. Workers + D1 stays the option for real accounts later. Vercel is not worth a port.
10. Quality bar for M1: unit tests for engine and scoring, one Playwright scenario, screenshots of each screen.
