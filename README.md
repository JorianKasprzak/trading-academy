# PROJECT ALPHA

Trading education through lessons and sustained practice, with $10,000 virtual capital and a synthetic BTC market. This is the original Project Alpha game: landing and callsign, career overview, trading terminal, and handbook. One game, not a menu of drills.

Educational simulation. No trades involve real financial assets and nothing in the game is financial advice. Prices come from the built-in synthetic market. There is no exchange connection and no API key.

## Run

Node 22+. The dev server and the production build use base path `/trading-academy/` (GitHub Pages project site).

```bash
npm ci
npm test
npm run dev
```

Open http://127.0.0.1:5173/trading-academy/ .

```bash
npm run build
npm run preview
```

Preview serves `dist/` at http://127.0.0.1:4173/trading-academy/ .

## GitHub Pages

`.github/workflows/pages.yml` runs `npm ci`, `npm test`, and `npm run build`, then uploads `dist/`.

The prototype kept each player in Cloudflare D1 and advanced the market with a server clock (`720 + floor((now - started) / 1000)`). Pages cannot host that Worker. `lib/local-game.ts` runs the same actions in the browser: the player row is saved under `project-alpha.player` in local storage, and the clock uses that same tick formula with the local time. Screens, career rules, handbook, terminal, and the trade loop are the prototype's.

A determined person can edit their own saved row. The order path still ignores prices, XP, and levels sent by the page.

## Career rules

- First eligible close: 50 XP. Later closes: 35 XP plus 15 for a net win at level 2, growing with level.
- Eligibility: hold 12 ticks (seconds), at least $100 exposure, 15 ticks between rewarded closes. Liquidations earn no XP. Increasing size or leverage never increases XP.
- Lessons award zero XP. Each level needs its theory check, an increasing XP target and multiple mission trades. Eligible trades automatically count for practice; levels 5 and 7 require short/leveraged trades respectively. The lesson remains a level-up requirement. Journals are optional.
- Levels 1–4 spot BTC. Level 5 short after its lesson. Level 7 2× after liquidation and leverage lessons. Level 12 5×. One position at a time.
- Isolated teaching model: fixed 5% maintenance, automatic liquidation, no periodic funding, borrow fees or live order book. Stop-loss and take-profit exits run on the same settlement path, with gap handling. Limit orders remain handbook exercises. 0.02% adverse spread and 0.05% fee per fill.
- Full curriculum: COURSE_ROADMAP.md. Level 44 is course completion, not a real-money certification.

Wallet allocation reserves 0–100% of available cash including entry fees, adjusted for leverage. Percentage orders are resized using the execution price and retain the 1 BTC limit.

Chart tools: horizontal lines, trend lines and rectangular zones anchored to price and time, with Undo/Clear. No XP for drawing.

Every lesson has a plain-English introduction, worked example, and expandable Learn more section. Risk sizing supports 0.5%, 1%, 2%, and custom budgets including estimated execution costs. Protection can be added, edited, or removed on an open trade.
