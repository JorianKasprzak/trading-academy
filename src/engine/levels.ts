import type { Candle } from './market';

/** Last confirmed swing low: a bar whose low is at or under both neighbours. */
export function lastSwingLow(candles: Candle[]): number {
  if (candles.length === 0) return 0;
  if (candles.length < 3) return Math.min(...candles.map((candle) => candle.low));
  let swing = Math.min(candles[0].low, candles[1].low);
  for (let i = 1; i < candles.length - 1; i++) {
    if (candles[i].low <= candles[i - 1].low && candles[i].low <= candles[i + 1].low) {
      swing = candles[i].low;
    }
  }
  return swing;
}

/** Last confirmed swing high. */
export function lastSwingHigh(candles: Candle[]): number {
  if (candles.length === 0) return 0;
  if (candles.length < 3) return Math.max(...candles.map((candle) => candle.high));
  let swing = Math.max(candles[0].high, candles[1].high);
  for (let i = 1; i < candles.length - 1; i++) {
    if (candles[i].high >= candles[i - 1].high && candles[i].high >= candles[i + 1].high) {
      swing = candles[i].high;
    }
  }
  return swing;
}

export function medianRange(candles: Candle[], lookback = 14): number {
  const slice = candles.slice(-lookback);
  const ranges = slice.map((candle) => candle.high - candle.low).sort((a, b) => a - b);
  if (ranges.length === 0) return 0;
  const mid = Math.floor(ranges.length / 2);
  return ranges.length % 2 ? ranges[mid] : Math.round((ranges[mid - 1] + ranges[mid]) / 2);
}
