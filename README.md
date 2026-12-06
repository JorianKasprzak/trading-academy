# PROJECT ALPHA

Trading education through lessons and sustained practice, with $10,000 virtual capital and a synthetic BTC market. Existing player balances, levels and completed lessons are preserved.

## Run

Node 22.13+: npm ci, npm run db:local, npm run dev. Open http://localhost:3000. The opaque HttpOnly cookie identifies a player stored in D1. Local and hosted databases are separate.

## Career rules

- First eligible close: 50 XP. Later closes: 35 XP plus 15 for a net win at level 2, growing with level.
- Eligibility: hold 12 server ticks (seconds), at least $100 exposure, 15 ticks between rewarded closes. Liquidations earn no XP. Increasing size or leverage never increases XP.
- Lessons award zero XP. Each level needs its theory check, an increasing XP target and multiple mission trades. Eligible trades automatically count for practice; levels 5 and 7 require short/leveraged trades respectively. The lesson remains a level-up requirement. Journals are optional. Old missed practice credit is recovered without increasing historical XP.
- Levels 1–4 spot BTC. Level 5 short after its lesson. Level 7 2× after liquidation and leverage lessons. Level 12 5×. One position at a time.
- Isolated teaching model: fixed 5% maintenance, automatic liquidation, no periodic funding, borrow fees or live order book. Stop-loss and take-profit exits execute on the server with gap handling and offline catch-up. Limit orders remain handbook exercises. 0.02% adverse spread and 0.05% fee per fill. No real assets.
- Full curriculum: COURSE_ROADMAP.md. Level 44 is course completion, not a real-money certification.

## Validate

npm test; npm run typecheck; npm run lint; npm run build. With local server running: npm run test:api and node tests/course.integration.mjs. Tests create their own accounts. The latter waits 19 seconds to test real server-clock XP eligibility.

Wallet allocation: the slider reserves 0–100% of available cash including entry fees, adjusted for leverage. Percentage orders are resized using the execution price on the server and retain the 1 BTC limit. Lesson markets append persistent stages when flat; price history and active positions are preserved. New stages introduce ranges, volume breakouts, short squeezes and mixed regimes. Prices remain synthetic; no live-price connection is enabled.

Chart tools: persisted horizontal lines, trend lines and rectangular zones anchored to price and time, with Undo/Clear. No XP for drawing. The chart coach teaches range reactions and volume breakout/retest setups with failure cases. Market stages version 2 run a two-minute cycle while preserving old stage histories.

Every lesson has a plain-English introduction, worked example, and expandable Learn more section. Risk sizing supports 0.5%, 1%, 2%, and custom budgets including estimated execution costs. Protection can be added, edited, or removed on an open trade.

Market version 3 (September 11): levels 3+ carry each episode ending into the next, with directional trends, pullbacks, volatility expansions, and failed moves. Volume peaks align with the lesson price path; the volume guide follows the active episode. Existing stages preserve history and open trades. Flat accounts upgrade automatically.

Advanced curriculum: 17 additional chapters (levels 27–43), preserving levels 1–26. Each has simple concepts, optional depth, a worked exercise and trading practice. Risk reminders appear throughout; advanced mission trades require an active stop-loss. OI, cross margin, anchored VWAP and partial exits are clearly labeled educational examples where the terminal has no live implementation.
