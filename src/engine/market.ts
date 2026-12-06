/**
 * Seeded BTC-like OHLCV. No exchange candles are bundled.
 * `hiddenStart` is metadata for a future licensed feed and is never copied
 * onto a candle. `priceScale` moves the path off any real print.
 * `time` is a bar index, not a calendar timestamp.
 */

export type Regime = 'trend' | 'range' | 'crash' | 'chop';

export type RegimeSegment = {
  regime: Regime;
  bars: number;
};

export type Candle = {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

export type ScenarioSpec = {
  id: string;
  seed: number;
  hiddenStart: string;
  priceScale: number;
  startCents: number;
  segments: RegimeSegment[];
};

export interface MarketDataProvider {
  readonly id: string;
  load(spec: ScenarioSpec): Candle[];
}

type RegimeParams = {
  drift: number;
  vol: number;
  revert: number;
};

const REGIMES: Record<Regime, RegimeParams> = {
  trend: { drift: 0.0024, vol: 0.006, revert: 0 },
  range: { drift: 0, vol: 0.0048, revert: 0.22 },
  crash: { drift: -0.014, vol: 0.012, revert: 0 },
  chop: { drift: 0, vol: 0.002, revert: 0.12 },
};

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function gaussian(rng: () => number): number {
  const u = Math.max(rng(), 1e-12);
  const v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export class SeededMarketProvider implements MarketDataProvider {
  readonly id = 'seeded-btc';

  load(spec: ScenarioSpec): Candle[] {
    const rng = mulberry32(spec.seed >>> 0);
    const candles: Candle[] = [];
    let price = spec.startCents;
    let sigma = 0.004;
    let bar = 0;
    let prevClose: number | null = null;
    for (const segment of spec.segments) {
      const params = REGIMES[segment.regime];
      const anchor = price;
      for (let i = 0; i < segment.bars; i++) {
        const z = gaussian(rng);
        const jump = rng() < 0.04 ? gaussian(rng) * 3.2 : 0;
        const shock = (z + jump) * sigma;
        const pull =
          params.revert > 0 ? params.revert * Math.log(anchor / price) : 0;
        const r = params.drift + pull + shock;
        sigma = Math.sqrt(
          params.vol * params.vol * 0.08 + 0.18 * r * r + 0.78 * sigma * sigma,
        );
        sigma = Math.min(Math.max(sigma, params.vol * 0.4), params.vol * 4);
        const open = price;
        const closeRaw = Math.max(500, open * Math.exp(r));
        const wickUp = Math.abs(gaussian(rng)) * sigma * open * 0.9;
        const wickDown = Math.abs(gaussian(rng)) * sigma * open * 0.9;
        const highRaw = Math.max(open, closeRaw) + wickUp;
        const lowRaw = Math.max(100, Math.min(open, closeRaw) - wickDown);
        const scale = spec.priceScale;
        const o = prevClose ?? Math.max(1, Math.round(open * scale));
        const c = Math.max(1, Math.round(closeRaw * scale));
        let h = Math.max(1, Math.round(highRaw * scale));
        let l = Math.max(1, Math.round(lowRaw * scale));
        h = Math.max(h, o, c);
        l = Math.min(l, o, c);
        const volume = Math.max(
          1,
          Math.round(900 * (0.55 + sigma / Math.max(params.vol, 1e-6)) * (0.65 + rng())),
        );
        candles.push({ time: bar, open: o, high: h, low: l, close: c, volume });
        prevClose = c;
        price = closeRaw;
        bar += 1;
      }
    }
    return candles;
  }
}

export const marketData: MarketDataProvider = new SeededMarketProvider();

export function meanLogReturn(candles: Candle[]): number {
  if (candles.length < 2) return 0;
  let sum = 0;
  for (let i = 1; i < candles.length; i++) {
    sum += Math.log(candles[i].close / candles[i - 1].close);
  }
  return sum / (candles.length - 1);
}
