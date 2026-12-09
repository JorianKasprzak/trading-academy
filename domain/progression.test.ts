import type { Player } from './trading';
import { describe, it, expect } from 'vitest';
import { initialPlayer, buy, close, settle, account } from './trading';
import { completeLesson, lessons, progression, MAX_LEVEL } from './progression';
import { normalizePlayer, requiredXp, rewardTrade } from './career';
import { solutions } from './mission-rules';
describe('practice career', () => {
  it('preserves legacy levels and balances', () => {
    const p = normalizePlayer({
      ...initialPlayer('legacy', 'Beginner'),
      careerLevel: undefined,
      xp: 1250,
    });
    expect(p.careerLevel).toBe(6);
    expect(p.cash).toBe(1000000);
  });
  it('lessons cannot power-level', () => {
    const p = {
      ...initialPlayer('a', 'Beginner'),
      careerLevel: 2,
      missionComplete: true,
    };
    const n = completeLesson(p, 'zones', [100, 110]);
    expect(n.xp).toBe(0);
    expect(progression(n).level).toBe(2);
    expect(() => completeLesson(n, 'volume', [6])).toThrow();
    expect(completeLesson(n, 'zones', [100, 110])).toEqual(n);
  });
  it('all levels require fresh practice and support graduation', () => {
    let p = initialPlayer('a', 'Beginner');
    let tick = 100;
    for (let level = 1; level < MAX_LEVEL; level++) {
      if (level > 1) {
        const lesson = lessons.find((l) => l.level === level)!;
        p = completeLesson(p, lesson.id, solutions[lesson.id]);
        expect(p.careerLevel).toBe(level);
      }
      for (let i = 0; i < 100 && p.careerLevel === level; i++) {
        tick += 60;
        p = rewardTrade(p, tick, 20, 10000, -10, level);
      }
      expect(p.careerLevel).toBe(level + 1);
      expect(p.levelXp).toBe(0);
    }
    expect(progression(p).complete).toBe(true);
  });
  it('rewards practice and net wins independent of stake', () => {
    const p = { ...initialPlayer('a', 'Beginner'), missionComplete: true };
    expect(rewardTrade(p, 100, 20, 10000, -1, 1).lastTradeXp).toBe(35);
    expect(rewardTrade(p, 100, 20, 900000, 1, 1).lastTradeXp).toBe(50);
    expect(rewardTrade(p, 100, 20, 10000, 1, 1).lastTradeXp).toBe(50);
  });
  it('blocks rapid churn, dust and liquidation rewards', () => {
    let p = initialPlayer('a', 'Beginner');
    expect(rewardTrade(p, 100, 1, 10000, 1, 1).xp).toBe(0);
    expect(rewardTrade(p, 100, 20, 100, 1, 1).xp).toBe(0);
    p = rewardTrade(p, 100, 20, 10000, 1, 1);
    expect(rewardTrade(p, 110, 20, 10000, 1, 2).xp).toBe(p.xp);
    expect(rewardTrade(p, 200, 20, 10000, 1, 2, true).xp).toBe(p.xp);
  });
  it('requires more XP at advanced levels', () =>
    expect(requiredXp(26)).toBeGreaterThan(requiredXp(2)));
  it('enforces early spot and lesson locks', () => {
    const p = initialPlayer('a', 'Beginner');
    expect(() => buy(p, 1000000, 6400000, 0, 'x', 'short')).toThrow();
    expect(() => buy(p, 1000000, 6400000, 0, 'x', 'long', 2)).toThrow();
  });
  it('accounts for short profits, losses and collateral', () => {
    const p = {
      ...initialPlayer('a', 'Beginner'),
      careerLevel: 7,
      completedLessons: ['shorts', 'liquidation', 'leverage'],
    };
    const opened = buy(p, 1000000, 6400000, 0, 'x', 'short', 2);
    expect(account(opened, 6400000).equity).toBeLessThan(p.cash);
    expect(close(opened, 6300000, 20).cash).toBeGreaterThan(p.cash);
    expect(close(opened, 6500000, 20).cash).toBeLessThan(p.cash);
  });
  it('liquidates at first crossed tick once and caps isolated losses', () => {
    const p = {
      ...initialPlayer('a', 'Beginner'),
      careerLevel: 7,
      completedLessons: ['shorts', 'liquidation', 'leverage'],
    };
    const opened = buy(p, 1000000, 6400000, 0, 'x', 'long', 2);
    const result = settle(opened, 50, (t) => (t < 10 ? 6400000 : 1000000));
    expect(result.position).toBeNull();
    expect(result.trades[0].exitTick).toBe(10);
    expect(result.cash).toBe(opened.cash);
    expect(result.lastTradeXp).toBe(0);
    expect(settle(result, 100, () => 1)).toEqual(result);
  });
});

it('completes the career through actual trades with lesson plans', () => {
  let p = initialPlayer('actual', 'Beginner'),
    tick = 0;
  for (let level = 1; level < MAX_LEVEL; level++) {
    if (level > 1) {
      const lesson = lessons.find((l) => l.level === level)!;
      p = completeLesson(p, lesson.id, solutions[lesson.id]);
    }
    for (let i = 0; i < 60 && p.careerLevel === level; i++) {
      tick += 60;
      p = buy(
        p,
        1000000,
        6400000,
        tick,
        'trade-' + tick,
        level === 5 ? 'short' : 'long',
        level === 7 ? 2 : 1,
        'Apply the current lesson, record entry and invalidation.',
        level >= 27 ? 6300000 : undefined,
      );
      p = close(p, 6400000, tick + 20);
    }
    expect(p.careerLevel).toBe(level + 1);
  }
  expect(progression(p).complete).toBe(true);
});
it('counts eligible practice automatically without a journal', () => {
  let p: Player = {
    ...initialPlayer('plan', 'Beginner'),
    careerLevel: 2,
    missionComplete: true,
    completedLessons: [],
  };
  for (let tick = 100; tick < 160; tick += 20)
    p = close(
      buy(p, 1000000, 6400000, tick, 'trade-' + tick),
      6400000,
      tick + 12,
    );
  expect(p.levelXp).toBeGreaterThanOrEqual(80);
  expect(p.practiceTrades).toBe(3);
  expect(p.careerLevel).toBe(2);
  p = completeLesson(p, 'zones', [100, 110]);
  expect(p.careerLevel).toBe(3);
});
it('restores previously missed practice credit without inventing XP', () => {
  const p: Player = {
    ...initialPlayer('restore', 'Beginner'),
    careerLevel: 2,
    missionComplete: true,
    levelXp: 32,
    practiceTrades: 0,
    practiceRulesVersion: undefined,
  };
  p.trades = [
    {
      id: 'old',
      quantity: 1000000,
      entry: 6400000,
      cost: 64000,
      entryFee: 32,
      tick: 10,
      exit: 6400000,
      exitFee: 32,
      exitTick: 30,
      pnl: -64,
      xp: 8,
      careerLevel: 2,
    },
  ];
  const n = normalizePlayer(p);
  expect(n.practiceTrades).toBe(1);
  expect(n.levelXp).toBe(32);
  expect(normalizePlayer(n)).toEqual(n);
});
