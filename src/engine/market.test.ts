import { describe, expect, it } from 'vitest';
import {
  SeededMarketProvider,
  meanLogReturn,
  type ScenarioSpec,
} from './market';

const provider = new SeededMarketProvider();

function spec(over: Partial<ScenarioSpec> = {}): ScenarioSpec {
  return {
    id: 't',
    seed: 42,
    hiddenStart: '2017-08-19T00:00:00Z',
    priceScale: 0.5,
    startCents: 8_000_000,
    segments: [{ regime: 'trend', bars: 80 }],
    ...over,
  };
}

describe('seeded market', () => {
  it('reproduces a seed and distinguishes seeds', () => {
    const a = provider.load(spec({ seed: 7 }));
    const b = provider.load(spec({ seed: 7 }));
    const c = provider.load(spec({ seed: 8 }));
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
  });

  it('emits valid OHLC, ascending bar indexes, and no calendar dates', () => {
    const candles = provider.load(spec({ segments: [{ regime: 'crash', bars: 40 }, { regime: 'range', bars: 40 }] }));
    expect(JSON.stringify(candles)).not.toContain('2017-08-19');
    for (const [index, candle] of candles.entries()) {
      expect(candle.time).toBe(index);
      expect(candle.high).toBeGreaterThanOrEqual(Math.max(candle.open, candle.close));
      expect(candle.low).toBeLessThanOrEqual(Math.min(candle.open, candle.close));
      expect(candle.low).toBeGreaterThan(0);
      expect(candle.volume).toBeGreaterThan(0);
      if (index) expect(candle.open).toBe(candles[index - 1].close);
    }
  });

  it('trends up, ranges flatter, and crashes down', () => {
    const trend = meanLogReturn(provider.load(spec({ seed: 11, segments: [{ regime: 'trend', bars: 120 }] })));
    const range = meanLogReturn(provider.load(spec({ seed: 11, segments: [{ regime: 'range', bars: 120 }] })));
    const crash = meanLogReturn(provider.load(spec({ seed: 11, segments: [{ regime: 'crash', bars: 120 }] })));
    expect(trend).toBeGreaterThan(0.001);
    expect(crash).toBeLessThan(-0.006);
    expect(Math.abs(range)).toBeLessThan(Math.abs(trend));
  });

  it('shows fat tails and volatility clustering', () => {
    const candles = provider.load(
      spec({ seed: 99, segments: [{ regime: 'trend', bars: 400 }] }),
    );
    const returns: number[] = [];
    for (let i = 1; i < candles.length; i++) {
      returns.push(Math.log(candles[i].close / candles[i - 1].close));
    }
    const abs = returns.map((r) => Math.abs(r)).sort((a, b) => a - b);
    const median = abs[Math.floor(abs.length / 2)];
    const extremes = returns.filter((r) => Math.abs(r) > median * 8).length;
    expect(extremes).toBeGreaterThan(0);
    let num = 0;
    let denA = 0;
    let denB = 0;
    const sq = returns.map((r) => r * r);
    const mean = sq.reduce((s, v) => s + v, 0) / sq.length;
    for (let i = 1; i < sq.length; i++) {
      const a = sq[i] - mean;
      const b = sq[i - 1] - mean;
      num += a * b;
      denA += a * a;
      denB += b * b;
    }
    const corr = num / Math.sqrt(denA * denB);
    expect(corr).toBeGreaterThan(0.05);
  });

  it('scales the price without changing the return path shape', () => {
    const low = provider.load(spec({ priceScale: 0.4 }));
    const high = provider.load(spec({ priceScale: 0.8 }));
    expect(high[10].close).toBeGreaterThan(low[10].close * 1.5);
    expect(meanLogReturn(low)).toBeCloseTo(meanLogReturn(high), 5);
  });
});
