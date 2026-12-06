import { describe, expect, it } from 'vitest';
import {
  maxDrawdown,
  s1Candles,
  s1Ready,
  s2Last,
  s2Ready,
  s2Stop,
  s4Ready,
  s4Support,
  s5HighRisk,
  s5LowRisk,
} from './drills';

describe('drills', () => {
  it('accepts a stop in the S1 band and rejects a tight one', () => {
    const last = s1Candles[s1Candles.length - 1].close;
    expect(s1Ready(Math.round(last * 0.98), last)).toBe(true);
    expect(s1Ready(last - 1, last)).toBe(false);
    expect(s1Ready(Math.round(last * 0.8), last)).toBe(false);
  });

  it('asks for 1% risk and at least 2R', () => {
    const twoR = s2Last + (s2Last - s2Stop) * 2;
    expect(s2Ready(1, Math.round(twoR))).toBe(true);
    expect(s2Ready(2, Math.round(twoR))).toBe(false);
    expect(s2Ready(1, s2Last + 10)).toBe(false);
  });

  it('wants the stop just beyond support', () => {
    expect(s4Ready(s4Support - Math.round(s4Support * 0.01))).toBe(true);
    expect(s4Ready(s4Support + 100)).toBe(false);
    expect(s4Ready(Math.round(s4Support * 0.5))).toBe(false);
  });

  it('shows a deeper drawdown at 5% than at 1%', () => {
    expect(maxDrawdown(s5HighRisk)).toBeGreaterThan(maxDrawdown(s5LowRisk));
    expect(s5LowRisk[s5LowRisk.length - 1]).toBeGreaterThan(s5HighRisk[s5HighRisk.length - 1]);
  });
});
