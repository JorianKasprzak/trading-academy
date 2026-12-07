import type { Candle } from './market';
import { lastSwingHigh, lastSwingLow, medianRange } from './levels';
import { plannedLoss } from './sizing';
import type { Side } from './trading';

export type StopReport = {
  distancePct: number;
  riskCents: number;
  beyondSwing: boolean;
  tooTight: boolean;
  swing: number;
  rangeCents: number;
  ok: boolean;
};

export function reportStop(input: {
  side: Side;
  entry: number;
  stop: number;
  candles: Candle[];
  quantity: number;
}): StopReport {
  const distance = Math.abs(input.entry - input.stop);
  const distancePct = input.entry > 0 ? distance / input.entry : 0;
  const swing = input.side === 'short' ? lastSwingHigh(input.candles) : lastSwingLow(input.candles);
  const beyondSwing = input.side === 'short' ? input.stop > swing : input.stop < swing;
  const correctSide = input.side === 'short' ? input.stop > input.entry : input.stop < input.entry;
  const rangeCents = medianRange(input.candles);
  const tooTight = distance < rangeCents * 0.5;
  const riskCents =
    correctSide && input.quantity > 0
      ? plannedLoss(input.quantity, input.entry, input.stop, input.side)
      : 0;
  const ok =
    correctSide &&
    beyondSwing &&
    !tooTight &&
    distancePct >= 0.004 &&
    distancePct <= 0.08;
  return { distancePct, riskCents, beyondSwing, tooTight, swing, rangeCents, ok };
}
