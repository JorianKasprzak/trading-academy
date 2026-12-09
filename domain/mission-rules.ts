import { advancedLessons } from './advanced-lessons';
// Server-side exercise validation. These are training models, not exchange engines.
export const solutions: Record<string, number[]> = {
  zones: [100, 110],
  volume: [6],
  risk: [0.1],
  candles: [8, 15],
  orders: [4, 100],
  costs: [16, 2.02, 13.98],
  reward: [20, 2],
  structure: [108, 2],
  sma: [106, 105.33],
  ema: [104, 104],
  atr: [8, 10],
  rsi: [3, 75],
  profile: [100, 50],
  liquidity: [402, 100.5],
  shorts: [60, -90],
  leverage: [5000, 150, 15],
  liquidation: [80, 920],
  funding: [3, 33],
  correlation: [600, 6],
  expectancy: [40, 0.2],
  drawdown: [20, 25],
  psychology: [0, 1],
  backtesting: [90, 91],
  news: [20, 60, 3],
  final: [2, 120, 124.28],
};
for (const lesson of advancedLessons) solutions[lesson.id] = lesson.answer;
export function correctAnswer(id: string, answer: number[]) {
  const expected = solutions[id];
  return (
    !!expected &&
    answer.length === expected.length &&
    answer.every(
      (n, i) => Number.isFinite(n) && Math.abs(n - expected[i]) < 0.005,
    )
  );
}
