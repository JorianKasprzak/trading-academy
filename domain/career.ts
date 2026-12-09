import { advancedLessons } from './advanced-lessons';
import type { Player } from './trading';
export const lessonOrder = [
  'zones',
  'volume',
  'risk',
  'shorts',
  'liquidation',
  'leverage',
  'funding',
  'candles',
  'orders',
  'costs',
  'atr',
  'reward',
  'structure',
  'sma',
  'ema',
  'rsi',
  'profile',
  'liquidity',
  'correlation',
  'expectancy',
  'drawdown',
  'psychology',
  'backtesting',
  'news',
  'final',
  ...advancedLessons.map((lesson) => lesson.id),
];
export const MAX_LEVEL = lessonOrder.length + 2;
export const levelOf = (p: Player) =>
  p.careerLevel ?? Math.min(27, Math.floor(p.xp / 250) + 1);
export const requiredXp = (level: number) =>
  level === 1 ? 50 : 60 + level * 10;
export const requiredTrades = (level: number) =>
  level === 1
    ? 1
    : level <= 4
      ? 2
      : Math.min(6, 3 + Math.floor((level - 5) / 6));
export function tradeXpRate(level: number) {
  return {
    base: 35 + 5 * Math.floor((level - 1) / 3),
    bonus: 15 + Math.floor(level / 3),
  };
}
export function normalizePlayer(p: Player): Player {
  if (p.curriculumVersion !== 2)
    p = {
      ...p,
      curriculumVersion: 2,
      ...(levelOf(p) >= 27 ? { practiceTrades: 0 } : {}),
    };
  const normalized = p.careerLevel
    ? p
    : { ...p, careerLevel: levelOf(p), levelXp: 0, practiceTrades: 0 };
  if (normalized.practiceRulesVersion === 2) return normalized;
  const level = levelOf(normalized);
  const recovered = normalized.trades.filter(
    (t) =>
      t.careerLevel === level &&
      (t.xp || 0) > 0 &&
      (level !== 5 || t.side === 'short') &&
      (level !== 7 || (t.leverage || 1) > 1) &&
      (level < 27 || t.stopLoss !== undefined),
  ).length;
  return {
    ...normalized,
    practiceRulesVersion: 2,
    practiceTrades: Math.max(normalized.practiceTrades || 0, recovered),
  };
}
export function advance(p: Player): Player {
  p = normalizePlayer(p);
  const level = levelOf(p);
  if (
    level < MAX_LEVEL &&
    (p.levelXp || 0) >= requiredXp(level) &&
    (p.practiceTrades || 0) >= requiredTrades(level) &&
    (level === 1 || p.completedLessons?.includes(lessonOrder[level - 2]))
  )
    return { ...p, careerLevel: level + 1, levelXp: 0, practiceTrades: 0 };
  return p;
}
export function rewardTrade(
  p: Player,
  tick: number,
  held: number,
  cost: number,
  pnl: number,
  entryLevel: number,
  liquidated = false,
  practiced = true,
): Player {
  p = normalizePlayer(p);
  const eligible =
    !liquidated &&
    held >= 12 &&
    cost >= 10000 &&
    tick - (p.lastRewardTick ?? -1000) >= 15;
  const reward = eligible
    ? p.missionComplete
      ? tradeXpRate(levelOf(p)).base +
        (pnl > 0 ? tradeXpRate(levelOf(p)).bonus : 0)
      : 50
    : 0;
  const reason = liquidated
    ? 'Liquidation: review your risk.'
    : held < 12
      ? 'Observe at least 12 seconds before closing.'
      : cost < 10000
        ? 'Use at least $100 simulated exposure for practice XP.'
        : !eligible
          ? 'XP cooldown: 15 seconds between rewarded closes.'
          : pnl > 0
            ? 'Practice + winning trade bonus'
            : 'Practice completed';
  return advance({
    ...p,
    xp: p.xp + reward,
    levelXp: (p.levelXp || 0) + (entryLevel === levelOf(p) ? reward : 0),
    practiceTrades:
      (p.practiceTrades || 0) +
      (reward > 0 && entryLevel === levelOf(p) && practiced ? 1 : 0),
    lastRewardTick: reward ? tick : p.lastRewardTick,
    lastTradeXp: reward,
    lastTradeReason: reason,
    missionComplete: p.missionComplete || reward > 0,
  });
}
