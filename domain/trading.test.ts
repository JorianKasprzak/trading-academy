import { describe, it, expect } from 'vitest';
import {
  initialPlayer,
  buy,
  close,
  account,
  fee,
  value,
  fillPrice,
} from './trading';
import { SyntheticMarketProvider, tickAt } from './market';
describe('integer accounting', () => {
  it('starts with exactly $10,000', () =>
    expect(initialPlayer('tester', 'Beginner').cash).toBe(1000000));
  it('calculates notional and rounding in integer cents', () => {
    expect(value(100000000, 10000)).toBe(10000);
    expect(value(1000000, 6312345)).toBe(63123);
    expect(fee(100000)).toBe(50);
  });
  it('applies adverse spread on both fills', () => {
    expect(fillPrice(1000000, 'buy')).toBe(1000200);
    expect(fillPrice(1000000, 'close')).toBe(999800);
  });
  it('accounts for entry/exit fees on a winning trade', () => {
    const p = buy(initialPlayer('a', 'Beginner'), 100000000, 10000, 720, 'a');
    expect(p.cash).toBe(989993);
    const end = close(p, 11000, 730);
    expect(end.trades[0].pnl).toBe(986);
    expect(end.cash).toBe(1000986);
    expect(end.position).toBeNull();
  });
  it('accounts for losses without manufacturing money', () => {
    const p = buy(initialPlayer('a', 'Beginner'), 100000000, 10000, 720, 'a');
    const end = close(p, 9000, 730);
    expect(end.cash).toBe(998987);
    expect(end.trades[0].pnl).toBe(-1013);
  });
  it('marks equity and unrealized independently of cash', () => {
    const p = buy(initialPlayer('a', 'Beginner'), 100000000, 10000, 720, 'a');
    expect(account(p, 11000)).toEqual({
      equity: 1000993,
      unrealized: 993,
      realized: 0,
      marketValue: 11000,
    });
  });
  it('cannot profit by immediately opening and closing unchanged market', () => {
    const p = buy(initialPlayer('a', 'Beginner'), 10000000, 6400000, 720, 'a');
    expect(close(p, 6400000, 720).cash).toBeLessThan(1000000);
  });
  it('rejects excessive, invalid, fractional or negative quantities', () => {
    for (const quantity of [0, -1, 9999, 1.2, NaN, Infinity, 100000001])
      expect(() =>
        buy(initialPlayer('a', 'Beginner'), quantity, 6400000, 720, 'a'),
      ).toThrow();
    expect(() =>
      buy(initialPlayer('a', 'Beginner'), 100000000, 6400000, 720, 'a'),
    ).toThrow('Insufficient');
  });
  it('prevents double opens and empty closes', () => {
    const p = buy(initialPlayer('a', 'Beginner'), 1000000, 6400000, 720, 'a');
    expect(() => buy(p, 1000000, 6400000, 720, 'b')).toThrow();
    expect(() => close(initialPlayer('a', 'Beginner'), 6400000, 720)).toThrow();
  });
  it('rewards the first completed round trip once, regardless of loss', () => {
    const first = close(
      buy(initialPlayer('a', 'Beginner'), 1000000, 6400000, 720, 'a'),
      6300000,
      740,
    );
    expect(first.xp).toBe(50);
    expect(first.missionComplete).toBe(true);
    const second = close(buy(first, 1000000, 6400000, 740, 'b'), 6500000, 750);
    expect(second.xp).toBe(50);
    expect(second.trades).toHaveLength(2);
  });
  it('does not mutate input state', () => {
    const p = initialPlayer('a', 'Beginner');
    buy(p, 1000000, 6400000, 720, 'a');
    expect(p.position).toBeNull();
    expect(p.cash).toBe(1000000);
  });
});
describe('deterministic simulation', () => {
  it('reproduces the same seed and distinguishes seeds', () => {
    const a = new SyntheticMarketProvider(123),
      b = new SyntheticMarketProvider(123),
      c = new SyntheticMarketProvider(456);
    expect(a.getCandles(999)).toEqual(b.getCandles(999));
    expect(a.getCandles(999)).not.toEqual(c.getCandles(999));
  });
  it('has valid OHLC, ascending times, positive prices, and no future candles', () => {
    const m = new SyntheticMarketProvider();
    const candles = m.getCandles(750);
    for (const [i, c] of candles.entries()) {
      expect(c.high).toBeGreaterThanOrEqual(Math.max(c.open, c.close));
      expect(c.low).toBeLessThanOrEqual(Math.min(c.open, c.close));
      expect(c.low).toBeGreaterThan(0);
      if (i) expect(c.time).toBeGreaterThan(candles[i - 1].time);
    }
    expect(candles.at(-1)?.close).toBe(m.getLatestPrice(750) / 100);
  });
  it('revealing future movement does not rewrite closed candles', () => {
    const m = new SyntheticMarketProvider();
    expect(m.getCandles(750).slice(1, -1)).toEqual(
      m.getCandles(756).slice(0, -2),
    );
  });
  it('derives simulation advancement from server time', () => {
    expect(tickAt(1000, 5000)).toBe(724);
    expect(tickAt(1000, 500)).toBe(720);
  });
});
