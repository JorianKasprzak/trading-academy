import { reportStop } from '../engine/feedback';
import { lastSwingHigh, lastSwingLow } from '../engine/levels';
import { marketData, type Candle } from '../engine/market';
import { fillPrice } from '../engine/trading';
import { formatUsd } from '../format';

export type DrillId = 's1' | 's2' | 's3' | 's4' | 's5';

export const DRILL_ORDER: DrillId[] = ['s1', 's2', 's3', 's4', 's5'];

export const DRILL_COPY: Record<DrillId, { title: string; body: string; task: string }> = {
  s1: {
    title: 'Orders en stop',
    body: 'Een stop-loss is de exit onder je entry. Te dicht, en ruis haalt je eruit. Te ver, en 1R wordt groot.',
    task: 'Je bent long. Zet je stop-loss onder het laatste swing low.',
  },
  s2: {
    title: 'Position sizing en R',
    body: '1R is de afstand van entry tot stop. De size volgt uit het risk percentage, niet uit een gevoel.',
    task: 'Open een long vanaf de laatste close. Doel: 1% risk en een target van minstens 2R.',
  },
  s3: {
    title: 'Trend en range',
    body: 'Een trend houdt richting. Een range keert terug naar het midden.',
    task: 'Je bent long op de trendgrafiek. Zet je stop onder het swing low en kies de trend.',
  },
  s4: {
    title: 'Support en invalidatie',
    body: 'Support is waar kopers eerder kwamen. De stop hoort voorbij dat niveau. Dat is de invalidatie.',
    task: 'Je bent long. Zet je stop net onder de support.',
  },
  s5: {
    title: 'Risk of ruin',
    body: 'Dezelfde reeks R, andere size. Een te grote size maakt een gewone losing streak fataal.',
    task: 'Je bent long met 1% risk. Kies de equity-curve die bij die size hoort.',
  },
};

function series(
  id: string,
  seed: number,
  priceScale: number,
  startCents: number,
  segments: { regime: 'trend' | 'range' | 'crash' | 'chop'; bars: number }[],
): Candle[] {
  return marketData.load({
    id,
    seed,
    hiddenStart: '2014-06-01T00:00:00Z',
    priceScale,
    startCents,
    segments,
  });
}

export const s1Candles = series('s1', 501, 0.55, 7_500_000, [{ regime: 'trend', bars: 72 }]);
export const s2Candles = series('s2', 502, 0.61, 7_200_000, [
  { regime: 'chop', bars: 20 },
  { regime: 'trend', bars: 52 },
]);
export const s2Last = s2Candles[s2Candles.length - 1].close;
export const s2Stop = Math.round(s2Last * 0.98);

export const s3Answer = 'B' as const;
export const s3A = series('s3a', 31, 0.62, 6_800_000, [{ regime: 'range', bars: 80 }]);
export const s3B = series('s3b', 32, 0.7, 6_200_000, [
  { regime: 'chop', bars: 16 },
  { regime: 'trend', bars: 64 },
]);

export const s4Candles = series('s4', 504, 0.49, 8_400_000, [{ regime: 'range', bars: 84 }]);
export const s4Support = Math.min(...s4Candles.slice(0, -5).map((candle) => candle.low));

export const RUIN_PATH = [-1, -1, -1, -1, -1, -1, 1, 1, -1, -1];

export function equityCurve(startCents: number, riskPercent: number, path: number[]): number[] {
  const points = [startCents];
  let equity = startCents;
  for (const r of path) {
    equity = Math.round(equity * (1 + (r * riskPercent) / 100));
    points.push(Math.max(0, equity));
  }
  return points;
}

export function maxDrawdown(points: number[]): number {
  let peak = points[0] ?? 0;
  let worst = 0;
  for (const point of points) {
    peak = Math.max(peak, point);
    if (peak > 0) worst = Math.max(worst, (peak - point) / peak);
  }
  return worst;
}

export const s5LowRisk = equityCurve(1_000_000, 1, RUIN_PATH);
export const s5HighRisk = equityCurve(1_000_000, 5, RUIN_PATH);
export const s5Candles = series('s5', 505, 0.58, 7_000_000, [{ regime: 'trend', bars: 48 }]);

export function s1Ready(stop: number, entry: number, candles: Candle[] = s1Candles): boolean {
  return reportStop({ side: 'long', entry, stop, candles, quantity: 1_000_000 }).ok;
}

export function drillTask(id: DrillId): string {
  if (id === 's1') {
    const close = s1Candles[s1Candles.length - 1].close;
    const entry = fillPrice(close, 'buy');
    return `Je bent long vanaf ${formatUsd(entry)}. Zet je stop-loss onder het laatste swing low (${formatUsd(lastSwingLow(s1Candles))}).`;
  }
  if (id === 's2') {
    return `Je opent een LONG vanaf ongeveer ${formatUsd(s2Last)}. Stop staat op ${formatUsd(s2Stop)}. Doel: 1% risk en een target van minstens 2R.`;
  }
  if (id === 's3') {
    const close = s3B[s3B.length - 1].close;
    const entry = fillPrice(close, 'buy');
    return `Je bent long vanaf ${formatUsd(entry)} op grafiek B. Doel: herken de trend en zet je stop onder het swing low (${formatUsd(lastSwingLow(s3B))}).`;
  }
  if (id === 's4') {
    const close = s4Candles[s4Candles.length - 1].close;
    const entry = fillPrice(close, 'buy');
    return `Je bent long vanaf ${formatUsd(entry)}. Doel: zet je stop net onder de support (${formatUsd(s4Support)}).`;
  }
  const close = s5Candles[s5Candles.length - 1].close;
  const entry = fillPrice(close, 'buy');
  return `Je bent long vanaf ${formatUsd(entry)} met 1% risk. Doel: kies de equity-curve van 1%, niet die van 5%.`;
}

export function shortStopAbove(stop: number, entry: number, candles: Candle[]): boolean {
  return stop > entry && stop > lastSwingHigh(candles);
}

export function s2Ready(riskPercent: number, target: number): boolean {
  if (riskPercent !== 1 || target <= s2Last) return false;
  const risk = s2Last - s2Stop;
  if (risk <= 0) return false;
  return (target - s2Last) / risk >= 2;
}

export function s4Ready(stop: number, support = s4Support): boolean {
  if (!Number.isSafeInteger(stop) || stop <= 0 || stop >= support) return false;
  return (support - stop) / support <= 0.08;
}

export function nextDrill(id: DrillId): DrillId | null {
  const index = DRILL_ORDER.indexOf(id);
  return index >= 0 && index < DRILL_ORDER.length - 1 ? DRILL_ORDER[index + 1] : null;
}
