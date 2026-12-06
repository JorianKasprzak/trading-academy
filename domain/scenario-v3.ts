import type { MarketStage } from './scenarios';
// Versioned so historical candles and fills remain reproducible.
export const EPISODE_TICKS = 240;
const noise = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const interpolate = (points: number[], phase: number) => {
  const x = Math.min(phase, 1) * (points.length - 1),
    i = Math.min(points.length - 2, Math.floor(x));
  return points[i] + (points[i + 1] - points[i]) * (x - i);
};
export function episode(stage: MarketStage, tick: number) {
  const elapsed = Math.max(0, tick - stage.tick),
    index = Math.floor(elapsed / EPISODE_TICKS),
    phase = (elapsed % EPISODE_TICKS) / EPISODE_TICKS;
  const seed = stage.tick + stage.level * 193 + index * 131;
  const direction = noise(seed) > 0.5 ? 1 : -1;
  const amplitude = 0.006 + noise(seed + 3) * 0.006;
  let points: number[], activity: number[], label: string;
  if ([28, 37, 38].includes(stage.level)) {
    points = [0, -0.15, 0.1, -0.15, -0.7, 0.1, 0.6, 0.25, 1.1].map(
      (v) => v * direction,
    );
    activity = [1, 1, 1, 1, 8, 6, 4, 2, 5];
    label = 'Sweep, reclaim and structure response';
  } else if ([29, 31].includes(stage.level)) {
    points = [0, 0.1, 0.2, 0.5, 1.3, 2.2, 1.5, 2.5, 2.8].map(
      (v) => v * direction,
    );
    activity = [1, 1, 2, 3, 8, 12, 5, 9, 6];
    label = 'Accelerating squeeze-like movement';
  } else if (stage.level === 3) {
    const failed = index % 3 === 2;
    points = failed
      ? [0, 0.15, -0.12, 0.15, 1.2, 0.15, -0.7, -0.45, -0.8]
      : [0, 0.15, -0.12, 0.15, 1.2, 0.15, 1.05, 1.45, 1.7];
    activity = [1, 1, 1, 1, 10, 1.2, failed ? 7 : 5, 3, 2];
    label = 'Volume breakout and retest';
  } else if (stage.level === 5) {
    points =
      index % 3 === 2
        ? [0, -0.2, -0.45, -0.2, 0.4, 1.1, 0.55, 0.8, 1]
        : [0, -0.3, -0.15, -0.8, -0.5, -1.25, -0.95, -1.7, -1.5];
    activity = [1, 2, 1, 5, 1, 6, 2, 5, 2];
    label = 'Downtrend, rallies and squeeze risk';
  } else if (stage.level === 4) {
    points = [0, 0.2, 0.6, 0.3, 1.1, 0.6, 1.5, 1.1, 1.8].map(
      (v) => v * direction,
    );
    activity = [1, 1, 2, 1, 4, 2, 5, 2, 3];
    label = 'Trend pullbacks and stop placement';
  } else if (stage.level <= 8) {
    points = (
      index % 2 === 0
        ? [0, 0.2, 0.5, 0.3, 1.1, 0.7, 1.7, 1.2, 2]
        : [0, 0.1, -0.2, -1.1, -0.8, -1.6, -1.2, -0.7, -1.1]
    ).map((v) => v * direction);
    activity = [1, 1, 2, 2, 7, 2, 8, 3, 4];
    label = 'Directional moves and volatility shocks';
  } else if (stage.level === 12 || stage.level === 25) {
    points = [0, 0.08, -0.06, 0.12, 1.8, 1.15, 2.2, 1.6, 2.5].map(
      (v) => v * direction,
    );
    activity = [0.8, 0.8, 1, 1, 12, 4, 7, 3, 5];
    label = 'Quiet trading followed by a volatility expansion';
  } else if ([14, 15, 16].includes(stage.level)) {
    points = [0, 0.35, 0.2, 0.9, 0.65, 1.4, 1.05, 1.8, 2.1].map(
      (v) => v * direction,
    );
    activity = [1, 2, 1, 3, 1, 4, 2, 4, 2];
    label = 'Trend structure with uneven pullbacks';
  } else {
    const mode = (index + stage.level) % 4;
    points = (
      mode === 0
        ? [0, 0.1, -0.15, 0.1, 1.1, 0.15, -0.6, -0.3, -0.9]
        : mode === 1
          ? [0, 0.3, 0.1, 0.8, 0.5, 1.3, 0.9, 1.7, 2]
          : mode === 2
            ? [0, 0.5, -0.4, 0.6, -0.3, 0.35, -0.5, 0.15, 0.2]
            : [0, -0.2, -0.5, -0.3, -1.1, -0.8, -1.6, -1.2, -1.9]
    ).map((v) => v * direction);
    activity =
      mode === 0 ? [1, 1, 1, 1, 9, 2, 6, 3, 4] : [1, 2, 1, 3, 2, 5, 2, 4, 2];
    label =
      mode === 2 ? 'Temporary consolidation' : 'Trend, breakout or failed move';
  }
  return {
    index,
    phase,
    points,
    activity,
    amplitude: stage.level === 3 ? 0.012 : amplitude,
    label,
  };
}
// Carry each episode's actual ending forward: no return to a fixed anchor.
// Cache deterministic prefixes across candle/settlement evaluations. Caches are
// an optimization only; rebuilding one produces identical historical prices.
const histories = new Map<string, number[]>();
function history(stage: MarketStage, index: number) {
  const key = `${stage.tick}:${stage.level}`;
  let values = histories.get(key);
  if (!values) {
    if (histories.size >= 32) histories.delete(histories.keys().next().value!);
    values = [0];
    histories.set(key, values);
  }
  while (values.length <= index) {
    const previous = values.at(-1)!;
    const e = episode(stage, stage.tick + (values.length - 1) * EPISODE_TICKS);
    // The instructional volume/short episodes can repeat in either direction
    // later. A broad reflecting boundary prevents exponential price runaways.
    let change = e.points[8] * e.amplitude;
    if (Math.abs(previous + change) > 0.6) change = -change;
    values.push(previous + change);
  }
  return values[index];
}
export function scenarioPrice(stage: MarketStage, tick: number) {
  const e = episode(stage, tick),
    start = history(stage, e.index),
    end = history(stage, e.index + 1);
  const orientation =
    Math.sign(end - start) === Math.sign(e.points[8]) ? 1 : -1;
  const micro =
    (Math.sin((tick - stage.tick) * 0.73) * 0.00014 +
      Math.sin((tick - stage.tick) * 0.19) * 0.00022) *
    Math.sin(Math.PI * e.phase);
  return Math.max(
    10000,
    Math.round(
      stage.anchor *
        Math.exp(
          start +
            interpolate(e.points, e.phase) * e.amplitude * orientation +
            micro,
        ),
    ),
  );
}
export function scenarioVolume(stage: MarketStage, tick: number) {
  const e = episode(stage, tick);
  return (3 + noise(tick + stage.tick) * 3) * interpolate(e.activity, e.phase);
}
export function breakoutGuide(stage: MarketStage, tick: number) {
  if (stage.level !== 3) return undefined;
  if (stage.version !== 3) return (stage.anchor + 13500) / 100;
  const e = episode(stage, tick);
  return (
    scenarioPrice(
      stage,
      stage.tick + e.index * EPISODE_TICKS + EPISODE_TICKS * 0.375,
    ) / 100
  );
}
