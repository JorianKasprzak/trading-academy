import { scenarioPrice, scenarioVolume } from './scenario-v3';
import { SyntheticMarketProvider } from './market';
import type { Player } from './trading';
import { levelOf } from './career';
export type MarketStage = {
  version?: number;
  tick: number;
  level: number;
  anchor: number;
};
export function scenarioName(level: number) {
  if ([28, 37, 38].includes(level))
    return 'Sweep, reclaim & structure practice';
  if ([29, 31].includes(level)) return 'Squeeze & crowded-position scenarios';
  if (level >= 27) return 'Advanced strategy & risk practice';
  return level <= 2
    ? 'Support & resistance range'
    : level === 3
      ? 'Volume & breakout lab'
      : level === 4
        ? 'Volatility & position sizing'
        : level === 5
          ? 'Downtrends & short squeezes'
          : level <= 8
            ? 'Directional moves & volatility shocks'
            : level <= 14
              ? 'Trends, pullbacks & failed breakouts'
              : 'Mixed market regimes';
}
const random = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export class LessonMarket extends SyntheticMarketProvider {
  constructor(private stages: MarketStage[] = []) {
    super();
  }
  private stage(t: number) {
    return this.stages.findLast((s) => s.tick <= t);
  }
  private shape(t: number, s: MarketStage) {
    const elapsed = t - s.tick,
      duration = (s.version ?? 1) >= 2 ? 120 : 480,
      cycle = Math.floor(elapsed / duration),
      phase = (elapsed % duration) / duration,
      seed = s.tick + s.level * 71 + cycle * 131;
    const direction = random(seed) > 0.5 ? 1 : -1;
    let knots: number[];
    if (s.level <= 2) knots = [0, 0.85, 0.1, -0.85, 0.15, 0.9, -0.1, -0.9, 0];
    else if (s.level === 3)
      knots =
        s.version === 2
          ? cycle % 3 === 2
            ? [0, 0.15, -0.15, 0.15, 0.9, 0.1, -0.5, -0.2, 0]
            : [0, 0.15, -0.15, 0.15, 1, 0.15, 0.8, 0.5, 0]
          : [0, 0.12, -0.1, 0.12, 0.9, 1.3, 0.8, 0.45, 0].map(
              (v) => v * direction,
            );
    else if (s.level === 5)
      knots = [0, -0.25, -0.15, -0.8, -0.6, -1.2, -0.3, -0.7, 0];
    else if (s.level <= 8)
      knots = [0, 0.15, -0.5, 0.65, 0.2, -0.9, -0.2, 0.8, 0].map(
        (v) => v * direction,
      );
    else if (s.level <= 14)
      knots = (
        cycle % 2
          ? [0, 0.15, 0.7, 1, 0.6, 0.25, -0.4, -0.15, 0]
          : [0, 0.15, -0.15, 0.6, 0.1, -0.7, -0.3, 0.2, 0]
      ).map((v) => v * direction);
    else
      knots = [
        0,
        ...Array.from(
          { length: 7 },
          (_, i) => (random(seed + i * 19) - 0.5) * 3,
        ),
        0,
      ];
    const segment = Math.min(7, Math.floor(phase * 8)),
      f = phase * 8 - segment;
    const curve = knots[segment] + (knots[segment + 1] - knots[segment]) * f;
    const amplitude =
      s.level <= 2 ? 600 : s.level === 3 ? 900 : 650 + random(seed + 2) * 900;
    const noise = Math.sin(elapsed * 0.19) * 22 + Math.sin(elapsed * 0.73) * 9;
    return curve * amplitude + noise;
  }
  override getLatestPrice(t: number) {
    const s = this.stage(t);
    if (s?.version === 3 && s.level > 2) return scenarioPrice(s, t);
    return s
      ? Math.max(10000, s.anchor + Math.round(this.shape(t, s) * 100))
      : super.getLatestPrice(t);
  }
  override getVolume(t: number) {
    const s = this.stage(t);
    if (!s) return super.getVolume(t);
    if (s.version === 3 && s.level > 2) return scenarioVolume(s, t);
    const phase =
        ((t - s.tick) % ((s.version ?? 1) >= 2 ? 120 : 480)) /
        ((s.version ?? 1) >= 2 ? 120 : 480),
      baseline = 2 + random(t + s.tick) * 5;
    const spike =
      s.level >= 3 &&
      ((phase > 0.375 && phase < 0.52) ||
        (s.level >= 5 && phase > 0.72 && phase < 0.8));
    return (
      baseline * (spike ? 6 : 1) * (s.level >= 15 ? 0.6 + random(t) * 2 : 1)
    );
  }
}
export const playerMarket = (p: Player) => new LessonMarket(p.marketStages);
// Append only at a flat account. Existing fills and past candles never change.
export function syncMarket(p: Player, tick: number): Player {
  if (
    p.position ||
    (p.marketStages?.at(-1)?.level === levelOf(p) &&
      p.marketStages?.at(-1)?.version === 3)
  )
    return p;
  return {
    ...p,
    marketStages: [
      ...(p.marketStages || []),
      {
        tick,
        version: 3,
        level: levelOf(p),
        anchor: playerMarket(p).getLatestPrice(tick),
      },
    ],
  };
}
