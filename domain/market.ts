export type Candle = {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};
export interface MarketDataProvider {
  getMarkets(): { symbol: string; name: string }[];
  getLatestPrice(tick: number): number;
  getCandles(tick: number, timeframe?: number): Candle[];
}
export const START_TIME = 1788825600;
export const tickAt = (started: number, now = Date.now()) =>
  720 + Math.max(0, Math.floor((now - started) / 1000));
export class SyntheticMarketProvider implements MarketDataProvider {
  constructor(private seed = 17421) {}
  getMarkets() {
    return [{ symbol: 'BTC/USD', name: 'Bitcoin' }];
  }
  getLatestPrice(t: number) {
    const wave = (i: number) =>
      Math.sin(i * 0.037 + this.seed) * 410 +
      Math.sin(i * 0.009 + this.seed * 0.3) * 890 +
      Math.sin(i * 0.17) * 54;
    return Math.round(
      (64200 + wave(t) + Math.sin(t * 0.73 + this.seed) * 12) * 100,
    );
  }
  getVolume(t: number) {
    return 2 + Math.abs(Math.sin(t + this.seed)) * 8;
  }
  getCandles(tick: number, timeframe = 1): Candle[] {
    const span = 6 * timeframe;
    const result: Candle[] = [];
    for (
      let start = Math.max(0, Math.floor(tick / span) * span - 119 * span);
      start <= tick;
      start += span
    ) {
      const values = Array.from(
        { length: Math.min(span, tick - start + 1) },
        (_, k) => this.getLatestPrice(start + k) / 100,
      );
      const open = this.getLatestPrice(Math.max(0, start - 1)) / 100;
      result.push({
        time: START_TIME + start * 10,
        open,
        high: Math.max(open, ...values),
        low: Math.min(open, ...values),
        close: values[values.length - 1],
        volume: Math.round(
          Array.from({ length: Math.min(span, tick - start + 1) }, (_, k) =>
            this.getVolume(start + k),
          ).reduce((a, b) => a + b, 0),
        ),
      });
    }
    return result;
  }
}
export const market = new SyntheticMarketProvider();
