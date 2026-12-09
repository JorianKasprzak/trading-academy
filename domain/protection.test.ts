import { describe, it, expect } from 'vitest';
import {
  initialPlayer,
  buy,
  settle,
  updateProtection,
  fillPrice,
  close,
  needsSettlement,
} from './trading';
import { riskQuantity, plannedLoss } from './sizing';
import { beginnerLessons } from './beginner-lessons';
import { deeperLessons } from './deeper-lessons';
import { lessonOrder } from './career';
import { completeLesson } from './progression';
const player = () => ({
  ...initialPlayer('ProtectionTest', 'Beginner'),
  careerLevel: 7,
  completedLessons: ['shorts', 'liquidation', 'leverage'],
});
describe('protective exits', () => {
  it.each(['long', 'short'] as const)(
    'closes a %s stop at the first crossing, using actual gap price',
    (side) => {
      const short = side === 'short',
        p = buy(
          player(),
          1000000,
          5000000,
          720,
          'stop',
          side,
          1,
          '',
          short ? 5100000 : 4900000,
          short ? 4800000 : 5200000,
        );
      const result = settle(p, 740, (t) =>
        t < 733 ? 5000000 : short ? 5120000 : 4880000,
      );
      expect(result.position).toBeNull();
      expect(result.trades[0].exitReason).toBe('stop_loss');
      expect(result.trades[0].exitTick).toBe(733);
      expect(result.trades[0].exit).toBe(
        fillPrice(short ? 5120000 : 4880000, short ? 'buy' : 'close'),
      );
      expect(settle(result, 750, () => 5000000)).toEqual(result);
      expect(() => close(result, 5000000, 750)).toThrow();
    },
  );
  it.each(['long', 'short'] as const)(
    'triggers a %s target and saves its reason',
    (side) => {
      const short = side === 'short',
        p = buy(
          player(),
          1000000,
          5000000,
          720,
          'target',
          side,
          1,
          '',
          undefined,
          short ? 4900000 : 5100000,
        );
      const result = settle(p, 740, () => (short ? 4890000 : 5110000));
      expect(result.trades[0].exitReason).toBe('take_profit');
      expect(result.trades[0].pnl).toBeGreaterThan(0);
    },
  );
  it('does not award XP for an immediately triggered stop', () => {
    const p = buy(
      initialPlayer('new', 'Beginner'),
      1000000,
      5000000,
      720,
      'quick',
      'long',
      1,
      '',
      4990000,
    );
    expect(settle(p, 721, () => 4980000).trades[0].xp).toBe(0);
  });
  it('uses bounded catch-up without skipping a future crossing', () => {
    const p = buy(
      player(),
      1000000,
      5000000,
      720,
      'offline',
      'long',
      1,
      '',
      4900000,
    );
    const first = settle(p, 5000, (t) => (t < 4400 ? 5000000 : 4800000));
    expect(first.position?.checkedTick).toBe(4320);
    const second = settle(first, 5000, (t) => (t < 4400 ? 5000000 : 4800000));
    expect(second.trades[0].exitTick).toBe(4400);
  });
  it('edits and removes exits without closing an unprotected spot trade', () => {
    const p = buy(player(), 1000000, 5000000, 720, 'edit');
    const protectedP = updateProtection(p, 5000000, 725, 4900000, 5100000);
    expect(needsSettlement(protectedP.position!)).toBe(true);
    const removed = updateProtection(protectedP, 5000000, 730);
    expect(needsSettlement(removed.position!)).toBe(false);
    expect(settle(removed, 740, () => 1000).position).not.toBeNull();
  });
  it('rejects invalid prices and wrong-side protection', () => {
    expect(() =>
      buy(player(), 1000000, 5000000, 720, 'bad', 'long', 1, '', 5100000),
    ).toThrow();
    expect(() =>
      buy(player(), 1000000, 5000000, 720, 'bad', 'short', 1, '', 4900000),
    ).toThrow();
    const p = buy(player(), 1000000, 5000000, 720, 'edit');
    expect(() => updateProtection(p, 5000000, 721, NaN)).toThrow();
    expect(() => updateProtection(p, 5000000, 721, 4900000, 4800000)).toThrow();
  });
});
describe('risk budgets', () => {
  it.each(['long', 'short'] as const)(
    'keeps estimated %s loss within 1% including fees',
    (side) => {
      const stop = side === 'long' ? 4900000 : 5100000,
        q = riskQuantity(1000000, 5000000, side, 1, stop, 1);
      const entry = fillPrice(5000000, side === 'long' ? 'buy' : 'close');
      expect(q).toBeGreaterThan(9000000);
      expect(q).toBeLessThan(10000000);
      expect(plannedLoss(q, entry, stop, side)).toBeLessThanOrEqual(10000);
      expect(plannedLoss(q, entry, stop, side)).toBeGreaterThanOrEqual(9997);
      expect(riskQuantity(1000000, 5000000, side, 5, stop, 1)).toBe(q);
    },
  );
  it('cannot exceed available funds and rejects missing stops', () => {
    const q = riskQuantity(1000000, 5000000, 'long', 1, 4999999, 5);
    const p = buy(player(), q, 5000000, 720, 'budget', 'long', 1, '', 4999999);
    expect(p.cash).toBeGreaterThanOrEqual(0);
    expect(riskQuantity(1000000, 5000000, 'long', 1, 0, 1)).toBe(0);
  });
});
describe('layered course', () => {
  it('provides a simple example, practice steps, and deeper explanation for every lesson', () => {
    for (const id of lessonOrder) {
      expect(beginnerLessons[id].concepts.length).toBeGreaterThanOrEqual(2);
      expect(beginnerLessons[id].example.length).toBeGreaterThan(30);
      expect(beginnerLessons[id].practice).toHaveLength(3);
      expect(deeperLessons[id].length).toBeGreaterThanOrEqual(2);
    }
  });
  it('accepts the visible 0.1 BTC risk example, not the old two-unit answer', () => {
    const p = {
      ...initialPlayer('risk', 'Beginner'),
      careerLevel: 4,
      missionComplete: true,
      completedLessons: ['zones', 'volume'],
    };
    expect(completeLesson(p, 'risk', [0.1]).completedLessons).toContain('risk');
    expect(() => completeLesson(p, 'risk', [2])).toThrow();
  });
});
