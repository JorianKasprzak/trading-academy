import { fee, value, fillPrice } from './trading';
export function walletQuantity(
  cash: number,
  price: number,
  side: 'long' | 'short',
  leverage: number,
  percent: number,
) {
  if (
    !Number.isSafeInteger(cash) ||
    cash <= 0 ||
    !Number.isSafeInteger(price) ||
    price <= 0 ||
    !Number.isFinite(percent) ||
    percent <= 0
  )
    return 0;
  const budget = Math.floor((cash * Math.min(100, percent)) / 100),
    entry = fillPrice(price, side === 'long' ? 'buy' : 'close');
  let low = 0,
    high = 100000000;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2),
      notional = value(mid, entry);
    if (Math.ceil(notional / leverage) + fee(notional) <= budget) low = mid;
    else high = mid - 1;
  }
  return low;
}

export function plannedLoss(
  quantity: number,
  entry: number,
  stop: number,
  side: 'long' | 'short',
) {
  const exit = fillPrice(stop, side === 'long' ? 'close' : 'buy'),
    cost = value(quantity, entry),
    proceeds = value(quantity, exit);
  return Math.max(
    0,
    (cost - proceeds) * (side === 'short' ? -1 : 1) + fee(cost) + fee(proceeds),
  );
}
export function riskQuantity(
  cash: number,
  price: number,
  side: 'long' | 'short',
  leverage: number,
  stop: number,
  riskPercent: number,
) {
  if (
    !Number.isSafeInteger(stop) ||
    stop <= 0 ||
    !Number.isFinite(riskPercent) ||
    riskPercent <= 0 ||
    (side === 'long' ? stop >= price : stop <= price)
  )
    return 0;
  const budget = Math.floor((cash * riskPercent) / 100),
    entry = fillPrice(price, side === 'long' ? 'buy' : 'close');
  const exit = fillPrice(stop, side === 'long' ? 'close' : 'buy');
  // Bound the difference of separately rounded notionals by one extra cent.
  // This is monotone in quantity, unlike subtracting two rounded values.
  const budgetLoss = (quantity: number) =>
    Math.ceil((quantity * Math.abs(entry - exit)) / 1e8) +
    1 +
    fee(value(quantity, entry)) +
    fee(value(quantity, exit));
  let low = 0,
    high = walletQuantity(cash, price, side, leverage, 100);
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (budgetLoss(mid) <= budget) low = mid;
    else high = mid - 1;
  }
  return low;
}
