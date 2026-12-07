import type { Candle } from './market';
import { mulberry32 } from './market';
import { manualClose, step, startReplay, type Plan, type Replay } from './replay';
import { plannedLoss } from './sizing';
import { buy, close, initialPlayer, type ExitReason, type Side } from './trading';
import { applyPrice } from './trading';
import { waypoints } from './replay';

export type ScoreParts = {
  risk: number;
  plan: number;
  execution: number;
  review: number;
  outcome: number;
  total: number;
  rMultiple: number;
  randomMedian: number;
};

export function riskPoints(entry: number, stop: number, target: number, riskPercent: number): number {
  let points = 0;
  if (riskPercent === 0.5 || riskPercent === 1) points += 12;
  else if (riskPercent === 2) points += 7;
  const stopDist = Math.abs(entry - stop) / entry;
  if (stopDist >= 0.004 && stopDist <= 0.04) points += 12;
  else if (stopDist >= 0.002 && stopDist <= 0.06) points += 6;
  const risk = Math.abs(entry - stop);
  const reward = Math.abs(target - entry);
  const rr = risk > 0 ? reward / risk : 0;
  if (rr >= 1.5) points += 6;
  else if (rr >= 1) points += 3;
  return Math.min(30, points);
}

export function planPoints(
  entry: number,
  stop: number,
  target: number,
  entryKind: Plan['entryKind'],
  limit: number | undefined,
  candles: Candle[],
  fillBar: number,
  side: Side = 'long',
): number {
  let points = 0;
  const risk = Math.abs(entry - stop);
  const reward = Math.abs(target - entry);
  const rr = risk > 0 ? reward / risk : 0;
  if (rr >= 2) points += 10;
  else if (rr >= 1.5) points += 6;
  else if (rr >= 1) points += 3;
  if (entryKind === 'limit' && limit !== undefined && fillBar > 0) {
    const last = candles[fillBar - 1].close;
    const pullback = side === 'short' ? (limit - last) / last : (last - limit) / last;
    points += pullback >= 0.001 && pullback <= 0.02 ? 8 : 4;
  } else {
    points += 4;
  }
  const from = Math.max(0, fillBar - 8);
  const lookback = candles.slice(from, Math.max(from + 1, fillBar));
  const swing =
    side === 'short'
      ? Math.max(...lookback.map((candle) => candle.high))
      : Math.min(...lookback.map((candle) => candle.low));
  const beyond = side === 'short' ? stop > swing : stop < swing;
  const rightSide =
    lookback.length > 0 &&
    (side === 'short' ? stop > lookback[lookback.length - 1].close : stop < lookback[lookback.length - 1].close);
  if (beyond) points += 7;
  else if (rightSide) points += 3;
  return Math.min(25, points);
}

export function executionPoints(exitReason: ExitReason, pnl: number, holdBars: number): number {
  let points = 0;
  if (exitReason === 'stop_loss' || exitReason === 'take_profit') points += 10;
  else if (pnl > 0) points += 5;
  else points += 2;
  if (holdBars >= 2 || exitReason === 'stop_loss' || exitReason === 'take_profit') points += 5;
  return Math.min(15, points);
}

export function reviewPoints(exitReason: ExitReason, choice: 'stop' | 'target' | 'entry'): number {
  const followed = exitReason === 'stop_loss' || exitReason === 'take_profit' ? 8 : 3;
  const answer = choice === 'stop' ? 7 : 2;
  return followed + answer;
}

export function outcomePoints(playerR: number, sample: number[]): number {
  if (sample.length === 0) return 0;
  const below = sample.filter((r) => r < playerR).length / sample.length;
  if (below >= 0.7) return 15;
  if (below >= 0.5) return 10;
  if (below >= 0.3) return 5;
  return 0;
}

export function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function simulateRandom(
  candles: Candle[],
  entryBar: number,
  quantity: number,
  stopDist: number,
  targetDist: number,
): number | null {
  const entryMid = candles[entryBar].open;
  const stop = Math.round(entryMid - stopDist);
  const target = Math.round(entryMid + targetDist);
  if (stop <= 0 || stop >= entryMid || target <= entryMid) return null;
  let player;
  try {
    player = buy(initialPlayer('random', 'M1', 0), quantity, entryMid, entryBar, 'r', 'long', 1, '', stop, target);
  } catch {
    return null;
  }
  const first = waypoints(candles[entryBar]).slice(1);
  for (const price of first) {
    if (!player.position) break;
    player = applyPrice(player, price);
  }
  for (let bar = entryBar + 1; bar < candles.length && player.position; bar++) {
    for (const price of waypoints(candles[bar])) {
      if (!player.position) break;
      player = applyPrice(player, price);
    }
  }
  if (player.position) {
    player = close(player, candles[candles.length - 1].close, candles.length, false, 'manual');
  }
  const trade = player.trades[0];
  const risk = plannedLoss(quantity, trade.entry, stop, 'long');
  if (risk <= 0) return 0;
  return trade.pnl / risk;
}

function simulateRandomShort(
  candles: Candle[],
  entryBar: number,
  quantity: number,
  stopDist: number,
  targetDist: number,
): number | null {
  const entryMid = candles[entryBar].open;
  const stop = Math.round(entryMid + stopDist);
  const target = Math.round(entryMid - targetDist);
  if (target <= 0 || stop <= entryMid || target >= entryMid) return null;
  let player;
  try {
    player = buy(
      initialPlayer('random', 'M1', 0),
      quantity,
      entryMid,
      entryBar,
      'r',
      'short',
      1,
      '',
      stop,
      target,
    );
  } catch {
    return null;
  }
  const first = waypoints(candles[entryBar]).slice(1);
  for (const price of first) {
    if (!player.position) break;
    player = applyPrice(player, price);
  }
  for (let bar = entryBar + 1; bar < candles.length && player.position; bar++) {
    for (const price of waypoints(candles[bar])) {
      if (!player.position) break;
      player = applyPrice(player, price);
    }
  }
  if (player.position) {
    player = close(player, candles[candles.length - 1].close, candles.length, false, 'manual');
  }
  const trade = player.trades[0];
  const risk = plannedLoss(quantity, trade.entry, stop, 'short');
  if (risk <= 0) return 0;
  return trade.pnl / risk;
}

export function randomShortRs(
  candles: Candle[],
  warmup: number,
  quantity: number,
  stopDist: number,
  targetDist: number,
  seed: number,
  samples = 24,
): number[] {
  const rng = mulberry32(seed);
  const last = Math.max(warmup, candles.length - 2);
  const span = Math.max(1, last - warmup);
  const out: number[] = [];
  for (let i = 0; i < samples; i++) {
    const bar = warmup + Math.floor(rng() * span);
    const r = simulateRandomShort(candles, bar, quantity, stopDist, targetDist);
    if (r !== null && Number.isFinite(r)) out.push(r);
  }
  return out;
}

export function randomRs(
  candles: Candle[],
  warmup: number,
  quantity: number,
  stopDist: number,
  targetDist: number,
  seed: number,
  samples = 24,
): number[] {
  const rng = mulberry32(seed);
  const last = Math.max(warmup, candles.length - 2);
  const span = Math.max(1, last - warmup);
  const out: number[] = [];
  for (let i = 0; i < samples; i++) {
    const bar = warmup + Math.floor(rng() * span);
    const r = simulateRandom(candles, bar, quantity, stopDist, targetDist);
    if (r !== null && Number.isFinite(r)) out.push(r);
  }
  return out;
}

export function scoreClosedTrade(input: {
  plan: Plan;
  candles: Candle[];
  warmup: number;
  fillBar: number;
  entryFill: number;
  exitReason: ExitReason;
  pnl: number;
  holdBars: number;
  choice: 'stop' | 'target' | 'entry';
  seed: number;
}): ScoreParts {
  const risk = riskPoints(input.entryFill, input.plan.stop, input.plan.target, input.plan.riskPercent);
  const plan = planPoints(
    input.entryFill,
    input.plan.stop,
    input.plan.target,
    input.plan.entryKind,
    input.plan.limit,
    input.candles,
    input.fillBar,
    input.plan.side,
  );
  const execution = executionPoints(input.exitReason, input.pnl, input.holdBars);
  const review = reviewPoints(input.exitReason, input.choice);
  const side = input.plan.side;
  const riskCash = plannedLoss(input.plan.quantity, input.entryFill, input.plan.stop, side);
  const rMultiple = riskCash > 0 ? input.pnl / riskCash : 0;
  const stopDist = Math.abs(input.entryFill - input.plan.stop);
  const targetDist = Math.abs(input.plan.target - input.entryFill);
  const sample =
    side === 'short'
      ? randomShortRs(input.candles, input.warmup, input.plan.quantity, stopDist, targetDist, input.seed)
      : randomRs(input.candles, input.warmup, input.plan.quantity, stopDist, targetDist, input.seed);
  const outcome = outcomePoints(rMultiple, sample);
  return {
    risk,
    plan,
    execution,
    review,
    outcome,
    total: risk + plan + execution + review + outcome,
    rMultiple,
    randomMedian: median(sample),
  };
}

export function playUntilDone(
  candles: Candle[],
  warmup: number,
  plan: Plan,
  maxSteps: number,
): Replay {
  let replay = startReplay(warmup);
  for (let i = 0; i < maxSteps && replay.status !== 'closed' && replay.status !== 'missed'; i++) {
    replay = step(replay, candles, plan, warmup);
  }
  if (replay.status === 'live' && replay.player.position) {
    replay = manualClose(replay, candles);
  }
  return replay;
}

export function coachText(parts: ScoreParts): string {
  const rows: { key: keyof Pick<ScoreParts, 'risk' | 'plan' | 'execution' | 'review' | 'outcome'>; max: number; text: string }[] = [
    {
      key: 'risk',
      max: 30,
      text: 'Houd 0,5% of 1% risk, en een stop die ruis overleeft zonder de trade zinloos ruim te maken.',
    },
    {
      key: 'plan',
      max: 25,
      text: 'Een target van minstens 2R en een stop voorbij de recente swing maken de invalidatie helder.',
    },
    {
      key: 'execution',
      max: 15,
      text: 'Laat stop of target de exit doen. Een vroege handmatige close is meestal ruis.',
    },
    {
      key: 'review',
      max: 15,
      text: 'De invalidatie is je stop. De target is het doel, de entry is alleen de fill.',
    },
    {
      key: 'outcome',
      max: 15,
      text: 'Deze R zat niet boven willekeurige entries met dezelfde stop en size. Eén trade bewijst geen edge.',
    },
  ];
  const weakest = rows.reduce((low, row) =>
    parts[row.key] / row.max < parts[low.key] / low.max ? row : low,
  );
  const r = `${parts.rMultiple >= 0 ? '+' : ''}${parts.rMultiple.toFixed(2)} R`;
  return `${r} tegen een mediaan van ${parts.randomMedian.toFixed(2)} R bij willekeurige entries. ${weakest.text}`;
}
