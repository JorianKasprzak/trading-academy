import { describe, expect, it } from 'vitest';
import {
  account,
  buy,
  close,
  fee,
  fillPrice,
  initialPlayer,
  needsSettlement,
  settle,
  updateProtection,
  value,
} from './trading';
import { plannedLoss, riskQuantity } from './sizing';

/**
 * Numeric cases ported from project-alpha domain/trading.test.ts and
 * domain/protection.test.ts. Career XP is intentionally absent.
 */
describe('integer accounting', () => {
  it('starts with exactly $10,000', () => {
    expect(initialPlayer('tester', 'Beginner').cash).toBe(1_000_000);
  });

  it('calculates notional and rounding in integer cents', () => {
    expect(value(100_000_000, 10_000)).toBe(10_000);
    expect(value(1_000_000, 6_312_345)).toBe(63_123);
    expect(fee(100_000)).toBe(50);
  });

  it('applies adverse spread on both fills', () => {
    expect(fillPrice(1_000_000, 'buy')).toBe(1_000_200);
    expect(fillPrice(1_000_000, 'close')).toBe(999_800);
  });

  it('accounts for entry and exit fees on a winning trade', () => {
    const opened = buy(initialPlayer('a', 'Beginner'), 100_000_000, 10_000, 720, 'a');
    expect(opened.cash).toBe(989_993);
    const end = close(opened, 11_000, 730);
    expect(end.trades[0].pnl).toBe(986);
    expect(end.cash).toBe(1_000_986);
    expect(end.position).toBeNull();
    expect(end.trades[0].xp).toBe(0);
  });

  it('accounts for losses without manufacturing money', () => {
    const opened = buy(initialPlayer('a', 'Beginner'), 100_000_000, 10_000, 720, 'a');
    const end = close(opened, 9_000, 730);
    expect(end.cash).toBe(998_987);
    expect(end.trades[0].pnl).toBe(-1013);
  });

  it('marks equity and unrealized independently of cash', () => {
    const opened = buy(initialPlayer('a', 'Beginner'), 100_000_000, 10_000, 720, 'a');
    expect(account(opened, 11_000)).toEqual({
      equity: 1_000_993,
      unrealized: 993,
      realized: 0,
      marketValue: 11_000,
    });
  });

  it('cannot profit by immediately opening and closing an unchanged market', () => {
    const opened = buy(initialPlayer('a', 'Beginner'), 10_000_000, 6_400_000, 720, 'a');
    expect(close(opened, 6_400_000, 720).cash).toBeLessThan(1_000_000);
  });

  it('rejects excessive, invalid, fractional or negative quantities', () => {
    for (const quantity of [0, -1, 9999, 1.2, Number.NaN, Number.POSITIVE_INFINITY, 100_000_001]) {
      expect(() => buy(initialPlayer('a', 'Beginner'), quantity, 6_400_000, 720, 'a')).toThrow();
    }
    expect(() => buy(initialPlayer('a', 'Beginner'), 100_000_000, 6_400_000, 720, 'a')).toThrow(
      'Insufficient',
    );
  });

  it('prevents double opens and empty closes', () => {
    const opened = buy(initialPlayer('a', 'Beginner'), 1_000_000, 6_400_000, 720, 'a');
    expect(() => buy(opened, 1_000_000, 6_400_000, 720, 'b')).toThrow();
    expect(() => close(initialPlayer('a', 'Beginner'), 6_400_000, 720)).toThrow();
  });

  it('does not pay XP for a second trade', () => {
    const first = close(
      buy(initialPlayer('a', 'Beginner'), 1_000_000, 6_400_000, 720, 'a'),
      6_300_000,
      740,
    );
    const second = close(buy(first, 1_000_000, 6_400_000, 740, 'b'), 6_500_000, 750);
    expect(second.trades.every((trade) => trade.xp === 0)).toBe(true);
    expect(second.trades).toHaveLength(2);
  });

  it('does not mutate input state', () => {
    const player = initialPlayer('a', 'Beginner');
    buy(player, 1_000_000, 6_400_000, 720, 'a');
    expect(player.position).toBeNull();
    expect(player.cash).toBe(1_000_000);
  });
});

describe('protective exits', () => {
  it.each(['long', 'short'] as const)(
    'closes a %s stop at the first crossing, using the gap price',
    (side) => {
      const short = side === 'short';
      const opened = buy(
        initialPlayer('Protection', 'M1'),
        1_000_000,
        5_000_000,
        720,
        'stop',
        side,
        1,
        '',
        short ? 5_100_000 : 4_900_000,
        short ? 4_800_000 : 5_200_000,
      );
      const result = settle(opened, 740, (t) =>
        t < 733 ? 5_000_000 : short ? 5_120_000 : 4_880_000,
      );
      expect(result.position).toBeNull();
      expect(result.trades[0].exitReason).toBe('stop_loss');
      expect(result.trades[0].exitTick).toBe(733);
      expect(result.trades[0].exit).toBe(
        fillPrice(short ? 5_120_000 : 4_880_000, short ? 'buy' : 'close'),
      );
      expect(settle(result, 750, () => 5_000_000)).toEqual(result);
      expect(() => close(result, 5_000_000, 750)).toThrow();
    },
  );

  it.each(['long', 'short'] as const)('triggers a %s target and saves its reason', (side) => {
    const short = side === 'short';
    const opened = buy(
      initialPlayer('Protection', 'M1'),
      1_000_000,
      5_000_000,
      720,
      'target',
      side,
      1,
      '',
      undefined,
      short ? 4_900_000 : 5_100_000,
    );
    const result = settle(opened, 740, () => (short ? 4_890_000 : 5_110_000));
    expect(result.trades[0].exitReason).toBe('take_profit');
    expect(result.trades[0].pnl).toBeGreaterThan(0);
  });

  it('does not award XP for an immediately triggered stop', () => {
    const opened = buy(
      initialPlayer('new', 'Beginner'),
      1_000_000,
      5_000_000,
      720,
      'quick',
      'long',
      1,
      '',
      4_990_000,
    );
    expect(settle(opened, 721, () => 4_980_000).trades[0].xp).toBe(0);
  });

  it('uses bounded catch-up without skipping a future crossing', () => {
    const opened = buy(
      initialPlayer('Protection', 'M1'),
      1_000_000,
      5_000_000,
      720,
      'offline',
      'long',
      1,
      '',
      4_900_000,
    );
    const first = settle(opened, 5000, (t) => (t < 4400 ? 5_000_000 : 4_800_000));
    expect(first.position?.checkedTick).toBe(4320);
    const second = settle(first, 5000, (t) => (t < 4400 ? 5_000_000 : 4_800_000));
    expect(second.trades[0].exitTick).toBe(4400);
  });

  it('edits and removes exits without closing an unprotected spot trade', () => {
    const opened = buy(initialPlayer('Protection', 'M1'), 1_000_000, 5_000_000, 720, 'edit');
    const protectedP = updateProtection(opened, 5_000_000, 725, 4_900_000, 5_100_000);
    expect(needsSettlement(protectedP.position!)).toBe(true);
    const removed = updateProtection(protectedP, 5_000_000, 730);
    expect(needsSettlement(removed.position!)).toBe(false);
    expect(settle(removed, 740, () => 1000).position).not.toBeNull();
  });

  it('rejects invalid prices and wrong-side protection', () => {
    expect(() =>
      buy(initialPlayer('Protection', 'M1'), 1_000_000, 5_000_000, 720, 'bad', 'long', 1, '', 5_100_000),
    ).toThrow();
    expect(() =>
      buy(initialPlayer('Protection', 'M1'), 1_000_000, 5_000_000, 720, 'bad', 'short', 1, '', 4_900_000),
    ).toThrow();
    const opened = buy(initialPlayer('Protection', 'M1'), 1_000_000, 5_000_000, 720, 'edit');
    expect(() => updateProtection(opened, 5_000_000, 721, Number.NaN)).toThrow();
    expect(() => updateProtection(opened, 5_000_000, 721, 4_900_000, 4_800_000)).toThrow();
  });
});

describe('risk budgets', () => {
  it.each(['long', 'short'] as const)('keeps estimated %s loss within 1% including fees', (side) => {
    const stop = side === 'long' ? 4_900_000 : 5_100_000;
    const quantity = riskQuantity(1_000_000, 5_000_000, side, 1, stop, 1);
    const entry = fillPrice(5_000_000, side === 'long' ? 'buy' : 'close');
    expect(quantity).toBeGreaterThan(9_000_000);
    expect(quantity).toBeLessThan(10_000_000);
    expect(plannedLoss(quantity, entry, stop, side)).toBeLessThanOrEqual(10_000);
    expect(plannedLoss(quantity, entry, stop, side)).toBeGreaterThanOrEqual(9997);
    expect(riskQuantity(1_000_000, 5_000_000, side, 5, stop, 1)).toBe(quantity);
  });

  it('cannot exceed available funds and rejects a missing stop', () => {
    const quantity = riskQuantity(1_000_000, 5_000_000, 'long', 1, 4_999_999, 5);
    const opened = buy(
      initialPlayer('budget', 'M1'),
      quantity,
      5_000_000,
      720,
      'budget',
      'long',
      1,
      '',
      4_999_999,
    );
    expect(opened.cash).toBeGreaterThanOrEqual(0);
    expect(riskQuantity(1_000_000, 5_000_000, 'long', 1, 0, 1)).toBe(0);
  });
});
