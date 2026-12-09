import { describe, it, expect } from 'vitest';
import { walletQuantity } from './sizing';
import { initialPlayer, buy, fee, value, fillPrice } from './trading';
import { LessonMarket, syncMarket, playerMarket } from './scenarios';
describe('wallet allocation', () => {
  it('returns zero at 0% and fits fees at every percentage/side/leverage', () => {
    for (const side of ['long', 'short'] as const)
      for (const lev of [1, 2, 5])
        for (const percent of [0, 1, 25, 50, 75, 100]) {
          const q = walletQuantity(1000000, 6400000, side, lev, percent),
            n = value(q, fillPrice(6400000, side === 'long' ? 'buy' : 'close'));
          expect(Math.ceil(n / lev) + fee(n)).toBeLessThanOrEqual(
            Math.floor((1000000 * percent) / 100),
          );
          if (percent === 0) expect(q).toBe(0);
        }
  });
  it('maximizes affordable quantity, respects cap and handles empty balances', () => {
    const q = walletQuantity(1000000, 6400000, 'long', 1, 100),
      n = value(q + 1, fillPrice(6400000, 'buy'));
    expect(n + fee(n)).toBeGreaterThan(1000000);
    expect(walletQuantity(1e9, 6400000, 'long', 5, 100)).toBe(1e8);
    expect(walletQuantity(0, 6400000, 'long', 1, 100)).toBe(0);
  });
  it('full wallet orders execute after repricing', () => {
    for (const price of [6200000, 6600000]) {
      const p = initialPlayer('a', 'Beginner');
      expect(
        buy(p, walletQuantity(p.cash, price, 'long', 1, 100), price, 720, 'x')
          .cash,
      ).toBeGreaterThanOrEqual(0);
    }
  });
});
describe('lesson markets', () => {
  it('changes future behavior without rewriting earlier prices or candles', () => {
    let p = syncMarket(initialPlayer('a', 'Beginner'), 720);
    const old = playerMarket(p);
    p = syncMarket({ ...p, careerLevel: 3 }, 960);
    const next = playerMarket(p);
    expect(next.getLatestPrice(960)).toBe(old.getLatestPrice(960));
    expect(next.getCandles(959)).toEqual(old.getCandles(959));
    expect(next.getLatestPrice(1100)).not.toBe(old.getLatestPrice(1100));
    expect(
      playerMarket(JSON.parse(JSON.stringify(p))).getCandles(1100),
    ).toEqual(next.getCandles(1100));
  });
  it('defers switching while a position is open', () => {
    const p = buy(
      syncMarket(initialPlayer('a', 'Beginner'), 720),
      1000000,
      6400000,
      720,
      'x',
    );
    const leveled = { ...p, careerLevel: 3 };
    expect(syncMarket(leveled, 800)).toBe(leveled);
  });
  it('has breakout-associated volume and timeframe aggregation', () => {
    const m = new LessonMarket([{ tick: 720, level: 3, anchor: 6400000 }]);
    expect(m.getVolume(930)).toBeGreaterThan(m.getVolume(800) * 2);
    const candle = m.getCandles(929, 5).at(-1)!;
    expect(candle.volume).toBe(
      Math.round(
        Array.from({ length: 30 }, (_, i) => m.getVolume(900 + i)).reduce(
          (a, b) => a + b,
          0,
        ),
      ),
    );
  });
  it('keeps OHLC coherent with execution price in every lesson', () => {
    for (let level = 1; level <= 27; level++) {
      const m = new LessonMarket([{ tick: 720, level, anchor: 6400000 }]);
      for (const t of [720, 910, 1199, 1200, 2500]) {
        const c = m.getCandles(t).at(-1)!;
        expect(c.close).toBe(m.getLatestPrice(t) / 100);
        expect(c.low).toBeGreaterThan(0);
        expect(c.high).toBeGreaterThanOrEqual(c.close);
        expect(c.low).toBeLessThanOrEqual(c.open);
      }
    }
  });
});

it('version 2 volume lesson breaks resistance, retests it and includes failures', () => {
  const m = new LessonMarket([
    { tick: 720, level: 3, anchor: 6400000, version: 2 },
  ]);
  const resistance = 6413500;
  expect(m.getLatestPrice(780)).toBeGreaterThan(resistance + 40000);
  expect(Math.abs(m.getLatestPrice(795) - resistance)).toBeLessThan(4000);
  expect(m.getLatestPrice(810)).toBeGreaterThan(resistance + 30000);
  expect(m.getVolume(775)).toBeGreaterThan(m.getVolume(795) * 2);
  expect(m.getLatestPrice(1050)).toBeLessThan(resistance);
});
