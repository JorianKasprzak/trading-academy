import { describe, expect, it } from 'vitest';
import type { Candle } from './market';
import { manualClose, startReplay, step } from './replay';
import type { Plan } from './replay';

function candle(time: number, open: number, high: number, low: number, close: number): Candle {
  return { time, open, high, low, close, volume: 10 };
}

const candles: Candle[] = [
  candle(0, 1_000_000, 1_010_000, 990_000, 1_005_000),
  candle(1, 1_005_000, 1_020_000, 900_000, 910_000),
];

const plan: Plan = {
  side: 'long',
  entryKind: 'market',
  stop: 950_000,
  target: 1_200_000,
  riskPercent: 1,
  quantity: 1_000_000,
};

describe('candle replay', () => {
  it('fills a market order on the first replay bar and stops on the wick', () => {
    const started = startReplay(1);
    const stepped = step(started, candles, plan, 1);
    expect(stepped.status).toBe('closed');
    expect(stepped.player.trades[0].exitReason).toBe('stop_loss');
    expect(stepped.player.trades[0].xp).toBe(0);
  });

  it('waits for a limit and can be closed by hand', () => {
    const limit: Plan = { ...plan, entryKind: 'limit', limit: 500_000, stop: 400_000, target: 800_000 };
    const started = startReplay(1);
    const stepped = step(started, candles, limit, 1);
    expect(stepped.status).toBe('missed');
    expect(stepped.player.position).toBeNull();
    expect(manualClose(stepped, candles).status).toBe('missed');
  });
});
