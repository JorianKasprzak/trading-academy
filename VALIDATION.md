# Validation

The playable app is the Project Alpha prototype, hosted as a static GitHub Pages build. `npm test` runs the domain suite plus the original API, career, slider, drawing and protection checks against the in-browser game store. `npm run build` typechecks and writes `dist/` with base path `/trading-academy/`. The notes below are the prototype's historical validation log.

# Validation — practice progression update, 2026-09-09

- 26 domain tests passed: spot accounting, deterministic candles, legacy migration, zero lesson XP, all levels through actual buys/closes with plans, net-win bonuses, cooldown/dust controls, side/leverage locks, short accounting and isolated liquidation.
- Typecheck and targeted lint passed. Production build passed.
- API integration passed: origin guard, strict inputs, idempotency, concurrent closes and persistence.
- Real-time career integration passed: new account, short/leverage locks, 19-second spot trade => level 2 and 20 XP; zone answer adds no XP and does not unlock the next lesson.
- Browser checked on localhost: existing AlphaTester retained level 5, cash and open position; handbook order, visible 0/110 XP bar, short lesson gate, leverage gates, practice-plan input and 0/4 mission trade goal verified. User's open position was not changed for testing.

Scope: local implementation. No hosted deployment performed in this update. Earlier publication approval remains unresolved.

Limitations: journal text is self-reported, not automated chart-analysis grading. Synthetic market, fixed 5% isolated maintenance model, no periodic funding/borrow charges or protective/limit order execution. Those order and funding topics remain handbook exercises.

Slider/scenario update: 33 domain tests passed, plus typecheck, targeted lint, existing API integration and slider.integration.mjs. Tests verify full-wallet fee affordability, quantity cap, server repricing, historical price/candle preservation, delayed transitions during positions, volume aggregation and coherent OHLC across all levels.

Learning-pace/drawing update: 35 domain tests, typecheck and lint passed. Drawings API tests passed (persistence, clear, validation, no XP); real-time course API test passed with 50 XP first close. Browser checked horizontal-line placement, zone dragging and saved drawing count. Trade journal is optional; missed current-level credit recovered. Volume v2 tests verify breakout, retest, continuation, failed example and volume contrast.

## Beginner lessons and protective exits — September 10

- All 25 chapters now have simple English concepts, examples, practice steps, simplified exercises, and optional deeper explanations. Level 1 also has a simple chart coach and Learn more.
- 48 domain tests passed, including 13 new protection/risk/course checks. Typecheck, targeted lint for changed application files, and production build passed.
- Existing API and real-time career integration passed. New protection integration passed: server-side risk sizing, removing/adding exits, automatic closure, saved exit reason, consistent accounting, and duplicate prevention.
- Browser verified existing player preservation, English lesson text, position protection editor, the 1% example, and expandable Learn more. The existing player position was not changed.
- Whole-repository lint still reports pre-existing issues in bundled UI components and the Windows compatibility helper; changed application files pass targeted lint.
- Stops and targets are now functional. Limit orders and ongoing funding remain educational exercises. Earlier limitation statements above describe historical releases.

## Evolving markets — September 11

53 domain tests passed. New tests cover visible breakout/retest/failure and volume contrast, non-resetting episode endpoints at every later level, strong level-7 direction, continuous episode boundaries, unchanged old history and balances on migration, migration deferral for open trades, and matching chart/execution prices on both timeframes after reload.

## Advanced curriculum expansion — September 11

- Added 17 chapters at levels 27–43; completion is now level 44. Existing level assignments, completed lesson IDs, total XP and balances remain intact. Pre-expansion graduation trades do not become advanced mission credit.
- Risk reminders appear in every unlocked handbook lesson and on-chart coach. Advanced mission trades require an active stop-loss; ordinary trade XP remains available, and lessons still award none.
- Added comparison tables for margin modes, sweeps, squeezes, OI, crowded positioning, VWAP, divergences and FVG examples. Broadened selected later market scenarios for sweep/reclaim and squeeze-like practice.
- Domain tests include a full career through real domain buy/close operations to level 44, solution field alignment, legacy graduation migration and stop-required mission credit. Typecheck and targeted application lint passed.
- Browser verified 42 handbook chapters, preserved existing player state, foundation/advanced labels, and the recurring risk check. The user's open trade was untouched.
- Live OI, cross margin, anchored VWAP tools, partial exits and daily lockouts remain explicitly labeled as educational examples where not implemented in the terminal.
