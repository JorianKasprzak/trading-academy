/**
 * Spot accounting ported from project-alpha `domain/trading.ts`.
 * Cash and prices are integer cents. Quantity is integer satoshis (1e8 = 1 BTC).
 * Fee is 5 bps. Each fill is 2 bps against the trader.
 * M1 only calls side "long" and leverage 1. Short and isolated margin stay
 * in the engine so the original numeric tests still run.
 */
export const STARTING_CASH = 1_000_000;

export type Side = 'long' | 'short';
export type ExitReason = 'manual' | 'stop_loss' | 'take_profit' | 'liquidation';

export type Position = {
  id: string;
  quantity: number;
  entry: number;
  entryFee: number;
  cost: number;
  tick: number;
  side: Side;
  leverage: number;
  margin: number;
  checkedTick: number;
  stopLoss?: number;
  takeProfit?: number;
  equityAtEntry: number;
  /** Optional journal line, copied onto the closed trade. */
  plan?: string;
  /** Set when the ticket sized the order from a risk percent before the fill. */
  riskPercent?: number;
  sizedByRisk?: boolean;
};

export type Trade = Position & {
  exit: number;
  exitFee: number;
  pnl: number;
  exitTick: number;
  exitReason: ExitReason;
  xp: number;
  note?: string;
};

export type Player = {
  username: string;
  experience: string;
  started: number;
  cash: number;
  position: Position | null;
  trades: Trade[];
};

export const initialPlayer = (
  username: string,
  experience: string,
  now = Date.now(),
): Player => ({
  username,
  experience,
  started: now,
  cash: STARTING_CASH,
  position: null,
  trades: [],
});

const rounded = (n: bigint, d: bigint) => Number((n + d / BigInt(2)) / d);

export const value = (quantity: number, price: number) =>
  rounded(BigInt(quantity) * BigInt(price), BigInt(100_000_000));

export const fee = (notional: number) =>
  rounded(BigInt(notional) * BigInt(5), BigInt(10_000));

export const fillPrice = (price: number, side: 'buy' | 'close') =>
  rounded(BigInt(price) * BigInt(side === 'buy' ? 10002 : 9998), BigInt(10000));

export function validateProtection(
  side: Side,
  mid: number,
  stopLoss?: number,
  takeProfit?: number,
) {
  for (const n of [stopLoss, takeProfit]) {
    if (
      n !== undefined &&
      (!Number.isSafeInteger(n) || n <= 0 || n > 1_000_000_000)
    ) {
      throw new Error('Enter a valid stop-loss or take-profit price.');
    }
  }
  if (
    stopLoss !== undefined &&
    (side === 'long' ? stopLoss >= mid : stopLoss <= mid)
  ) {
    throw new Error(
      side === 'long'
        ? 'Place your stop below the current price.'
        : 'Place your stop above the current price.',
    );
  }
  if (
    takeProfit !== undefined &&
    (side === 'long' ? takeProfit <= mid : takeProfit >= mid)
  ) {
    throw new Error(
      side === 'long'
        ? 'Place your target above the current price.'
        : 'Place your target below the current price.',
    );
  }
}

export function buy(
  p: Player,
  quantity: number,
  mid: number,
  tick: number,
  id: string,
  side: Side = 'long',
  leverage = 1,
  plan = '',
  stopLoss?: number,
  takeProfit?: number,
): Player {
  if (plan.length > 280) throw new Error('Plan is too long.');
  if (p.position) {
    throw new Error('Close your open position before placing another trade.');
  }
  if (
    !Number.isSafeInteger(quantity) ||
    quantity < 10_000 ||
    quantity > 100_000_000
  ) {
    throw new Error('Choose between 0.0001 and 1 BTC.');
  }
  if (![1, 2, 5].includes(leverage)) throw new Error('Invalid leverage.');
  validateProtection(side, mid, stopLoss, takeProfit);
  const entry = fillPrice(mid, side === 'long' ? 'buy' : 'close');
  const cost = value(quantity, entry);
  const entryFee = fee(cost);
  const margin = Math.ceil(cost / leverage);
  if (margin + entryFee > p.cash) {
    throw new Error(
      'Insufficient available balance. Choose a smaller position.',
    );
  }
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
      checkedTick: tick,
      plan: plan.trim(),
    },
  };
}

export function close(
  p: Player,
  mid: number,
  tick: number,
  liquidated = false,
  exitReason: ExitReason = 'manual',
): Player {
  if (!p.position) throw new Error('You have no open position to close.');
  const pos = p.position;
  const exit = fillPrice(mid, pos.side === 'short' ? 'buy' : 'close');
  const proceeds = value(pos.quantity, exit);
  const exitFee = fee(proceeds);
  const margin = pos.margin ?? pos.cost;
  const gross = (proceeds - pos.cost) * (pos.side === 'short' ? -1 : 1);
  const returned = Math.max(0, margin + gross - exitFee);
  const pnl = returned - margin - pos.entryFee;
  const trade: Trade = {
    ...pos,
    exit,
    exitFee,
    pnl,
    exitTick: tick,
    exitReason: liquidated ? 'liquidation' : exitReason,
    xp: 0,
  };
  return {
    ...p,
    cash: p.cash + returned,
    position: null,
    trades: [trade, ...p.trades].slice(0, 200),
  };
}

export function account(p: Player, price: number) {
  const pos = p.position;
  const marketValue = pos ? value(pos.quantity, price) : 0;
  const gross = pos
    ? (marketValue - pos.cost) * (pos.side === 'short' ? -1 : 1)
    : 0;
  const margin = pos ? (pos.margin ?? pos.cost) : 0;
  return {
    equity: p.cash + Math.max(0, margin + gross),
    unrealized: pos ? gross - pos.entryFee : 0,
    realized: p.cash + (pos ? margin + pos.entryFee : 0) - STARTING_CASH,
    marketValue,
  };
}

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
    ) {
      return close(p, priceAt(t), t, true);
    }
    const mid = priceAt(t);
    const short = pos.side === 'short';
    if (
      pos.stopLoss !== undefined &&
      (short ? mid >= pos.stopLoss : mid <= pos.stopLoss)
    ) {
      return close(p, mid, t, false, 'stop_loss');
    }
    if (
      pos.takeProfit !== undefined &&
      (short ? mid <= pos.takeProfit : mid >= pos.takeProfit)
    ) {
      return close(p, mid, t, false, 'take_profit');
    }
  }
  return { ...p, position: { ...pos, checkedTick: end } };
}

export const needsSettlement = (pos: Position) =>
  pos.side === 'short' ||
  (pos.leverage ?? 1) > 1 ||
  pos.stopLoss !== undefined ||
  pos.takeProfit !== undefined;

export function updateProtection(
  p: Player,
  mid: number,
  tick: number,
  stopLoss?: number,
  takeProfit?: number,
): Player {
  if (!p.position) throw new Error('This trade is already closed.');
  validateProtection(p.position.side, mid, stopLoss, takeProfit);
  return {
    ...p,
    position: { ...p.position, stopLoss, takeProfit, checkedTick: tick },
  };
}

export function applyPrice(p: Player, price: number): Player {
  if (!p.position) return p;
  const tick = (p.position.checkedTick ?? p.position.tick) + 1;
  return settle(p, tick, () => price);
}

/** Isolated maintenance: position equity at or under 5% of notional. Spot 1× longs do not liquidate. */
export function maintenanceBreached(pos: Position, price: number): boolean {
  if (pos.side !== 'short' && (pos.leverage ?? 1) <= 1) return false;
  const gross =
    (value(pos.quantity, price) - pos.cost) * (pos.side === 'short' ? -1 : 1);
  const margin = pos.margin ?? pos.cost;
  return margin + gross <= Math.ceil(pos.cost * 0.05);
}

/**
 * Price at which isolated margin liquidates, using the same test as `settle`.
 * Long: the highest breached price. Short: the lowest. Null when the side cannot liquidate.
 */
export function liquidationPrice(pos: Position): number | null {
  if (pos.side !== 'short' && (pos.leverage ?? 1) <= 1) return null;
  if (pos.side === 'short') {
    let high = Math.max(pos.entry + 1, Math.ceil(pos.entry * 1.05));
    while (!maintenanceBreached(pos, high) && high < 1_000_000_000) {
      high = Math.min(1_000_000_000, high * 2);
    }
    if (!maintenanceBreached(pos, high)) return null;
    let low = pos.entry;
    let answer = high;
    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      if (maintenanceBreached(pos, mid)) {
        answer = mid;
        high = mid - 1;
      } else low = mid + 1;
    }
    return answer;
  }
  if (!maintenanceBreached(pos, 1)) return null;
  let low = 1;
  let high = Math.max(1, pos.entry);
  let answer = 1;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (maintenanceBreached(pos, mid)) {
      answer = mid;
      low = mid + 1;
    } else high = mid - 1;
  }
  return answer;
}
