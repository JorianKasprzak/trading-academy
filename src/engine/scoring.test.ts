import { describe, expect, it } from 'vitest';
import { marketData } from './market';
import { SCENARIOS, presentScenario } from '../content/scenarios';
import {
  executionPoints,
  median,
  outcomePoints,
  planPoints,
  reviewPoints,
  riskPoints,
  scoreClosedTrade,
} from './scoring';
import type { Candle } from './market';

describe('scoring', () => {
  it('caps each category and sums to at most 100', () => {
    expect(riskPoints(1_000_000, 970_000, 1_080_000, 1)).toBe(30);
    expect(riskPoints(1_000_000, 990_000, 1_005_000, 5)).toBeLessThan(20);
    expect(executionPoints('take_profit', 100, 3)).toBe(15);
    expect(executionPoints('manual', -50, 0)).toBe(2);
    expect(reviewPoints('stop_loss', 'stop')).toBe(15);
    expect(reviewPoints('manual', 'entry')).toBe(5);
    expect(outcomePoints(2, [-1, -0.5, 0, 0.2, 0.4])).toBe(15);
    expect(outcomePoints(-2, [-1, -0.5, 0, 0.2, 0.4])).toBe(0);
    const flat: Candle[] = [
      { time: 0, open: 1_000_000, high: 1_000_000, low: 1_000_000, close: 1_000_000, volume: 1 },
    ];
    expect(planPoints(1_000_000, 960_000, 1_100_000, 'market', undefined, flat, 0)).toBeGreaterThan(0);
    const parts = scoreClosedTrade({
      plan: {
        side: 'long',
        entryKind: 'market',
        stop: 970_000,
        target: 1_080_000,
        riskPercent: 1,
        quantity: 100_000,
      },
      candles: Array.from({ length: 12 }, (_, time) => ({
        time,
        open: 1_000_000,
        high: 1_010_000,
        low: 960_000,
        close: 1_000_000,
        volume: 1,
      })),
      warmup: 4,
      fillBar: 4,
      entryFill: 1_000_200,
      exitReason: 'take_profit',
      pnl: 400,
      holdBars: 3,
      choice: 'stop',
      seed: 5,
    });
    expect(parts.total).toBe(parts.risk + parts.plan + parts.execution + parts.review + parts.outcome);
    expect(parts.total).toBeLessThanOrEqual(100);
    expect(parts.risk).toBeLessThanOrEqual(30);
    expect(parts.plan).toBeLessThanOrEqual(25);
    expect(parts.execution).toBeLessThanOrEqual(15);
    expect(parts.review).toBeLessThanOrEqual(15);
    expect(parts.outcome).toBeLessThanOrEqual(15);
    expect(median([1, 3, 2])).toBe(2);
  });

  it('does not leak hidden dates into the visible scenario', () => {
    const visible = presentScenario(SCENARIOS[0]);
    const blob = JSON.stringify(visible);
    expect(blob).not.toContain(SCENARIOS[0].hiddenStart);
    expect(blob).not.toContain('hiddenStart');
    expect(visible.candles.length).toBeGreaterThan(visible.warmup);
    expect(marketData.load(SCENARIOS[0])).toEqual(visible.candles);
  });
});
