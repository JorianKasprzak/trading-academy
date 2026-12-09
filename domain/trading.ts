import type { ChartDrawing } from './drawings';
import type { MarketStage } from './scenarios';
import { levelOf, normalizePlayer, rewardTrade, lessonOrder } from './career';
export type Position = {
  id: string;
  quantity: number;
  entry: number;
  entryFee: number;
  cost: number;
  tick: number;
  side?: 'long' | 'short';
  leverage?: number;
  margin?: number;
  careerLevel?: number;
  checkedTick?: number;
  plan?: string;
  practiceReady?: boolean;
  stopLoss?: number;
  takeProfit?: number;
  equityAtEntry?: number;
};
export type Trade = Position & {
  exit: number;
  exitFee: number;
  pnl: number;
  exitTick: number;
  exitReason?: 'manual' | 'stop_loss' | 'take_profit' | 'liquidation';
  xp?: number;
  reason?: string;
};
export type Player = {
  drawings?: ChartDrawing[];
  practiceRulesVersion?: number;
  curriculumVersion?: number;
  marketStages?: MarketStage[];
  username: string;
  experience: string;
  started: number;
  cash: number;
  xp: number;
  missionComplete: boolean;
  position: Position | null;
  trades: Trade[];
  processed: string[];
  lastAction: number;
  completedLessons?: string[];
  careerLevel?: number;
  levelXp?: number;
  practiceTrades?: number;
  lastRewardTick?: number;
  lastTradeXp?: number;
  lastTradeReason?: string;
};
export const initialPlayer = (
  username: string,
  experience: string,
  now = Date.now(),
): Player => ({
  username,
  experience,
  started: now,
  cash: 1000000,
  xp: 0,
  missionComplete: false,
  position: null,
  trades: [],
  processed: [],
  lastAction: 0,
  careerLevel: 1,
  levelXp: 0,
  practiceTrades: 0,
});
const rounded = (n: bigint, d: bigint) => Number((n + d / BigInt(2)) / d);
export const value = (quantity: number, price: number) =>
  rounded(BigInt(quantity) * BigInt(price), BigInt(100000000));
export const fee = (notional: number) =>
  rounded(BigInt(notional) * BigInt(5), BigInt(10000));
export const fillPrice = (price: number, side: 'buy' | 'close') =>
  rounded(BigInt(price) * BigInt(side === 'buy' ? 10002 : 9998), BigInt(10000));
export function buy(
  p: Player,
  quantity: number,
  mid: number,
  tick: number,
  id: string,
  side: 'long' | 'short' = 'long',
  leverage = 1,
  plan = '',
  stopLoss?: number,
  takeProfit?: number,
): Player {
  p = normalizePlayer(p);
  if (p.position)
    throw new Error('Close your open position before placing another trade.');
  if (
    !Number.isSafeInteger(quantity) ||
    quantity < 10000 ||
    quantity > 100000000
  )
    throw new Error('Choose between 0.0001 and 1 BTC.');
  if (
    side === 'short' &&
    (levelOf(p) < 5 || !p.completedLessons?.includes('shorts'))
  )
    throw new Error('Short selling unlocks at level 5 after its lesson.');
  if (![1, 2, 5].includes(leverage)) throw new Error('Invalid leverage.');
  if (
    leverage > 1 &&
    (levelOf(p) < 7 ||
      !p.completedLessons?.includes('leverage') ||
      !p.completedLessons?.includes('liquidation'))
  )
    throw new Error(
      'Complete liquidation and leverage lessons at level 7 first.',
    );
  if (leverage === 5 && levelOf(p) < 12)
    throw new Error('5× unlocks at level 12.');
  validateProtection(side, mid, stopLoss, takeProfit);
  const entry = fillPrice(mid, side === 'long' ? 'buy' : 'close'),
    cost = value(quantity, entry),
    entryFee = fee(cost),
    margin = Math.ceil(cost / leverage);
  if (margin + entryFee > p.cash)
    throw new Error(
      'Insufficient available balance. Choose a smaller position.',
    );
  return {
    ...p,
    cash: p.cash - margin - entryFee,
    position: {
      id,
      stopLoss,
      takeProfit,
      equityAtEntry: p.cash,
      quantity,
      entry,
      entryFee,
      cost,
      tick,
      side,
      leverage,
      margin,
      careerLevel: levelOf(p),
      checkedTick: tick,
      plan: plan.trim().slice(0, 280),
      practiceReady:
        levelOf(p) === 1 ||
        !!p.completedLessons?.includes(lessonOrder[levelOf(p) - 2]),
    },
  };
}
export function close(
  p: Player,
  mid: number,
  tick: number,
  liquidated = false,
  exitReason: Trade['exitReason'] = 'manual',
): Player {
  if (!p.position) throw new Error('You have no open position to close.');
  const pos = p.position,
    exit = fillPrice(mid, pos.side === 'short' ? 'buy' : 'close'),
    proceeds = value(pos.quantity, exit),
    exitFee = fee(proceeds),
    margin = pos.margin ?? pos.cost;
  const gross = (proceeds - pos.cost) * (pos.side === 'short' ? -1 : 1),
    returned = Math.max(0, margin + gross - exitFee),
    pnl = returned - margin - pos.entryFee;
  const level = levelOf(p),
    practiced =
      level === 1 ||
      ((level !== 5 || pos.side === 'short') &&
        (level !== 7 || (pos.leverage ?? 1) > 1) &&
        (level < 27 || pos.stopLoss !== undefined));
  const rewarded = rewardTrade(
    p,
    tick,
    tick - pos.tick,
    pos.cost,
    pnl,
    pos.careerLevel ?? level,
    liquidated,
    practiced,
  );
  if (rewarded.lastTradeXp && !practiced)
    rewarded.lastTradeReason +=
      ' · XP earned; mission needs a short at level 5, leverage at level 7, or an active stop-loss in the advanced track (level 27+).';
  const trade: Trade = {
    ...pos,
    exit,
    exitFee,
    pnl,
    exitTick: tick,
    exitReason: liquidated ? 'liquidation' : exitReason,
    xp: rewarded.lastTradeXp,
    reason: rewarded.lastTradeReason,
  };
  return {
    ...rewarded,
    cash: p.cash + returned,
    position: null,
    trades: [trade, ...p.trades].slice(0, 200),
  };
}
export function account(p: Player, price: number) {
  const pos = p.position,
    marketValue = pos ? value(pos.quantity, price) : 0,
    gross = pos
      ? (marketValue - pos.cost) * (pos.side === 'short' ? -1 : 1)
      : 0,
    margin = pos ? (pos.margin ?? pos.cost) : 0;
  return {
    equity: p.cash + Math.max(0, margin + gross),
    unrealized: pos ? gross - pos.entryFee : 0,
    realized: p.cash + (pos ? margin + pos.entryFee : 0) - 1000000,
    marketValue,
  };
}
// Educational isolated margin: fixed 5% maintenance, no exchange-specific tiers or funding accrual.
export function settle(
  p: Player,
  tick: number,
  priceAt: (tick: number) => number,
): Player {
  const pos = p.position;
  if (!pos || !needsSettlement(pos)) return p;
  const end = Math.min(tick, (pos.checkedTick ?? pos.tick) + 3600);
  for (let t = (pos.checkedTick ?? pos.tick) + 1; t <= end; t++) {
    const gross =
      (value(pos.quantity, priceAt(t)) - pos.cost) *
      (pos.side === 'short' ? -1 : 1);
    if (
      (pos.side === 'short' || (pos.leverage ?? 1) > 1) &&
      (pos.margin ?? pos.cost) + gross <= Math.ceil(pos.cost * 0.05)
    )
      return close(p, priceAt(t), t, true);
    const mid = priceAt(t),
      short = pos.side === 'short';
    if (
      pos.stopLoss !== undefined &&
      (short ? mid >= pos.stopLoss : mid <= pos.stopLoss)
    )
      return close(p, mid, t, false, 'stop_loss');
    if (
      pos.takeProfit !== undefined &&
      (short ? mid <= pos.takeProfit : mid >= pos.takeProfit)
    )
      return close(p, mid, t, false, 'take_profit');
  }
  return { ...p, position: { ...pos, checkedTick: end } };
}

export const needsSettlement = (pos: Position) =>
  pos.side === 'short' ||
  (pos.leverage ?? 1) > 1 ||
  pos.stopLoss !== undefined ||
  pos.takeProfit !== undefined;
export function validateProtection(
  side: 'long' | 'short',
  mid: number,
  stopLoss?: number,
  takeProfit?: number,
) {
  for (const n of [stopLoss, takeProfit])
    if (
      n !== undefined &&
      (!Number.isSafeInteger(n) || n <= 0 || n > 1000000000)
    )
      throw new Error('Enter a valid stop-loss or take-profit price.');
  if (
    stopLoss !== undefined &&
    (side === 'long' ? stopLoss >= mid : stopLoss <= mid)
  )
    throw new Error(
      side === 'long'
        ? 'Place your stop below the current price.'
        : 'Place your stop above the current price.',
    );
  if (
    takeProfit !== undefined &&
    (side === 'long' ? takeProfit <= mid : takeProfit >= mid)
  )
    throw new Error(
      side === 'long'
        ? 'Place your target above the current price.'
        : 'Place your target below the current price.',
    );
}
export function updateProtection(
  p: Player,
  mid: number,
  tick: number,
  stopLoss?: number,
  takeProfit?: number,
): Player {
  if (!p.position) throw new Error('This trade is already closed.');
  validateProtection(p.position.side || 'long', mid, stopLoss, takeProfit);
  return {
    ...p,
    position: { ...p.position, stopLoss, takeProfit, checkedTick: tick },
  };
}
