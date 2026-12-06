# PROJECT ALPHA architecture

Strict TypeScript, React/Vinext, Tailwind/shadcn, Lightweight Charts, Cloudflare D1/Drizzle. All capital is virtual.

- domain/career.ts: explicit saved career level, per-level XP and mission trade count. Optional-field migration preserves legacy level inferred from old XP. XP cannot bypass lessons or mission trades.
- domain/trading.ts: integer cents/satoshis, directional spread, fees, long/short exposure, collateral and isolated liquidation. One open position. Old positions default to spot long.
- domain/progression.ts and curriculum.ts: lessons ordered around unlocks. Correct answers record completion, never XP.
- domain/practice.ts: distinct application prompt for every chapter. Position plans and XP explanations remain in trade history.
- app/api/game: strict input and origin validation, opaque HttpOnly cookie, cooldown, idempotency, D1 compare-and-swap. User-supplied prices/XP/levels are rejected.
- Settlement scans unseen server ticks in bounded 3,600-tick chunks; snapshots remain at processed time during catch-up, and new actions wait. GET and POST persist automatic exits with compare-and-swap, preventing double payouts. Plain spot positions need no liquidation scan.

The margin model fixes maintenance at 5% of entry notional and caps isolated collateral loss; it is not an exchange engine. Funding, protective orders and order-book depth are lesson exercises. No paid competitions or real-money transactions. Optional JSON state fields require no D1 schema migration.
