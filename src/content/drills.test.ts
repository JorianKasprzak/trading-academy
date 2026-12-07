import { describe, expect, it } from 'vitest';
import { lastSwingLow } from '../engine/levels';
import { fillPrice } from '../engine/trading';
import {
  drillTask,
  maxDrawdown,
  s1Candles,
  s1Ready,
  s2Last,
  s2Ready,
  s2Stop,
  s4Candles,
  s4Ready,
  s4Support,
  s5HighRisk,
  s5LowRisk,
} from './drills';

describe('drills', () => {
  it('accepts a long stop beyond the swing and rejects a tight or wrong-side one', () => {
    const last = s1Candles[s1Candles.length - 1].close;
    const swing = lastSwingLow(s1Candles);
    const beyond = Math.min(swing - Math.round(last * 0.01), Math.round(last * 0.97));
    expect(s1Ready(beyond, last, s1Candles)).toBe(true);
    expect(s1Ready(last - 1, last, s1Candles)).toBe(false);
    expect(s1Ready(last + 100, last, s1Candles)).toBe(false);
    expect(s1Ready(Math.round(last * 0.5), last, s1Candles)).toBe(false);
    expect(drillTask('s1')).toMatch(/long/i);
    expect(drillTask('s1')).toContain('$');
    expect(drillTask('s2')).toMatch(/LONG/);
    expect(drillTask('s4')).toMatch(/support/);
    const entry = fillPrice(last, 'buy');
    const drilled = Math.round(swing * 0.995);
    expect(drilled).toBeLessThan(entry);
    expect(s1Ready(drilled, entry, s1Candles)).toBe(true);
  });

  it('asks for 1% risk and at least 2R', () => {
    const twoR = s2Last + (s2Last - s2Stop) * 2;
    expect(s2Ready(1, Math.round(twoR))).toBe(true);
    expect(s2Ready(2, Math.round(twoR))).toBe(false);
    expect(s2Ready(1, s2Last + 10)).toBe(false);
  });

  it('wants the stop just beyond support', () => {
    const close = s4Candles[s4Candles.length - 1].close;
    const drilled = Math.round(s4Support * 0.99);
    expect(drilled).toBeLessThan(close);
    expect(s4Ready(s4Support - Math.round(s4Support * 0.01))).toBe(true);
    expect(s4Ready(s4Support + 100)).toBe(false);
    expect(s4Ready(Math.round(s4Support * 0.5))).toBe(false);
  });

  it('shows a deeper drawdown at 5% than at 1%', () => {
    expect(maxDrawdown(s5HighRisk)).toBeGreaterThan(maxDrawdown(s5LowRisk));
    expect(s5LowRisk[s5LowRisk.length - 1]).toBeGreaterThan(s5HighRisk[s5HighRisk.length - 1]);
  });
});
