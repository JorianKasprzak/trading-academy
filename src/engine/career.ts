/**
 * Career math ported from project-alpha `domain/career.ts`.
 *
 * Kept: 44 levels, requiredXp, requiredTrades, tradeXpRate, practice gates
 * (short at level 5, leverage at level 7, stop from level 27), and the
 * first eligible action at 50 XP.
 *
 * Changed: XP follows the process score (risk 30, plan 25, execution 15,
 * review 15, outcome 15). Outcome is the only PnL slice, and it cannot
 * outweigh the process slice. Handbook quizzes are not required to advance.
 *
 * Floor time is candles, not the original 1-second server tick. A rewarded
 * close needs one bar of hold, $100 exposure, and two bars since the previous
 * rewarded close. Those stand in for the 12-tick hold and 15-tick cooldown.
 */
import type { DrillId } from '../content/drills';
import { levelByNumber, levelContext, type CareerLevelDef } from '../content/careerLevels';
import type { Side } from './trading';

export const MAX_LEVEL = 44;
export const MIN_EXPOSURE_CENTS = 10_000;
export const MIN_HOLD_BARS = 1;
export const REWARD_GAP_BARS = 2;
export const PROCESS_MAX = 85;
export const OUTCOME_MAX = 15;

export type ProcessParts = {
  risk: number;
  plan: number;
  execution: number;
  review: number;
  outcome: number;
};

export type CareerSave = {
  careerLevel: number;
  xp: number;
  levelXp: number;
  practiceTrades: number;
  missionComplete: boolean;
  lastRewardBar: number | null;
};

export type RankId = 'spot' | 'short' | 'leverage' | 'foundation' | 'advanced' | 'complete';

export type CareerRank = {
  id: RankId;
  from: number;
  to: number;
  title: string;
};

/** Stages from the original README: spot, short, leverage, foundation, advanced, completion. */
export const RANKS: CareerRank[] = [
  { id: 'spot', from: 1, to: 4, title: 'Spot' },
  { id: 'short', from: 5, to: 6, title: 'Short' },
  { id: 'leverage', from: 7, to: 11, title: 'Leverage' },
  { id: 'foundation', from: 12, to: 26, title: 'Foundation' },
  { id: 'advanced', from: 27, to: 43, title: 'Advanced' },
  { id: 'complete', from: 44, to: 44, title: 'Course complete' },
];

export function emptyCareer(): CareerSave {
  return {
    careerLevel: 1,
    xp: 0,
    levelXp: 0,
    practiceTrades: 0,
    missionComplete: false,
    lastRewardBar: null,
  };
}

export function requiredXp(level: number): number {
  return level === 1 ? 50 : 60 + level * 10;
}

export function requiredTrades(level: number): number {
  if (level === 1) return 1;
  if (level <= 4) return 2;
  return Math.min(6, 3 + Math.floor((level - 5) / 6));
}

export function tradeXpRate(level: number): { base: number; bonus: number } {
  return {
    base: 35 + 5 * Math.floor((level - 1) / 3),
    bonus: 15 + Math.floor(level / 3),
  };
}

/** Legacy saves inferred a level from total XP, capped at 27. */
export function levelFromLegacyXp(xp: number): number {
  return Math.min(27, Math.floor(Math.max(0, xp) / 250) + 1);
}

export function rankFor(level: number): CareerRank {
  return RANKS.find((rank) => level >= rank.from && level <= rank.to) ?? RANKS[0];
}

export function unlocks(level: number) {
  return {
    short: level >= 5,
    leverage2: level >= 7,
    limit: level >= 10,
    leverage5: level >= 12,
  };
}

export function clampLevel(level: number): number {
  if (!Number.isInteger(level)) return 1;
  return Math.min(MAX_LEVEL, Math.max(1, level));
}

function clampScore(value: number, max: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.min(max, value);
}

export function clampParts(parts: ProcessParts): ProcessParts {
  return {
    risk: clampScore(parts.risk, 30),
    plan: clampScore(parts.plan, 25),
    execution: clampScore(parts.execution, 15),
    review: clampScore(parts.review, 15),
    outcome: clampScore(parts.outcome, OUTCOME_MAX),
  };
}

/**
 * Process maps onto `base`. Outcome maps onto a slice no larger than 15/85 of
 * that process XP, so a win cannot outpay the process. No process means no XP,
 * even if the trade won. The first action that already has a real process
 * (at least 55/85) still pays the original 50 XP floor.
 */
export function xpFromProcess(level: number, raw: ProcessParts, firstMission: boolean): number {
  const parts = clampParts(raw);
  const process = parts.risk + parts.plan + parts.execution + parts.review;
  if (process <= 0) return 0;
  const { base } = tradeXpRate(clampLevel(level));
  const processXp = Math.round((base * process) / PROCESS_MAX);
  const outcomeSlice = Math.round((base * parts.outcome) / PROCESS_MAX);
  const outcomeCap = Math.floor((processXp * OUTCOME_MAX) / PROCESS_MAX);
  const outcomeXp = Math.min(outcomeSlice, outcomeCap);
  const scaled = processXp + outcomeXp;
  if (firstMission && process >= 55) return Math.max(50, scaled);
  return scaled;
}

export function drillProcess(id: DrillId): ProcessParts {
  if (id === 's1') return { risk: 0, plan: 25, execution: 15, review: 15, outcome: 0 };
  if (id === 's2') return { risk: 30, plan: 25, execution: 15, review: 0, outcome: 0 };
  if (id === 's3') return { risk: 0, plan: 25, execution: 15, review: 15, outcome: 0 };
  if (id === 's4') return { risk: 0, plan: 25, execution: 15, review: 0, outcome: 0 };
  return { risk: 30, plan: 0, execution: 0, review: 15, outcome: 0 };
}

export type PracticeShape = {
  side: Side;
  leverage: number;
  stopLoss?: number;
};

/** Same mission filters as the original close(): short at 5, leverage at 7, stop from 27. */
export function countsAsPractice(level: number, trade: PracticeShape): boolean {
  if (level === 5 && trade.side !== 'short') return false;
  if (level === 7 && trade.leverage <= 1) return false;
  if (level >= 27 && trade.stopLoss === undefined) return false;
  return true;
}

export function floorProcess(input: {
  cost: number;
  holdBars: number;
  liquidated: boolean;
  riskSet: boolean;
  sizedByRisk: boolean;
  stopPlaced: boolean;
  targetPlaced: boolean;
  journal: boolean;
  pnl: number;
}): ProcessParts | null {
  if (input.liquidated || input.cost < MIN_EXPOSURE_CENTS || input.holdBars < MIN_HOLD_BARS) return null;
  const risk = (input.riskSet ? 15 : 0) + (input.riskSet && input.sizedByRisk ? 15 : 0);
  const plan = (input.stopPlaced ? 15 : 0) + (input.targetPlaced ? 10 : 0);
  return {
    risk,
    plan,
    execution: 15,
    review: input.journal ? 15 : 0,
    outcome: input.pnl > 0 ? 15 : 0,
  };
}

export function canAdvance(career: CareerSave): boolean {
  const level = clampLevel(career.careerLevel);
  if (level >= MAX_LEVEL) return false;
  return career.levelXp >= requiredXp(level) && career.practiceTrades >= requiredTrades(level);
}

export function advanceCareer(career: CareerSave): CareerSave {
  let next = { ...career, careerLevel: clampLevel(career.careerLevel) };
  if (!canAdvance(next)) return next;
  return {
    ...next,
    careerLevel: next.careerLevel + 1,
    levelXp: 0,
    practiceTrades: 0,
  };
}

export function applyCareerXp(
  career: CareerSave,
  xp: number,
  practice: boolean,
  rewardBar: number | null,
): CareerSave {
  if (xp <= 0) return career;
  return advanceCareer({
    ...career,
    xp: career.xp + xp,
    levelXp: career.levelXp + xp,
    practiceTrades: career.practiceTrades + (practice ? 1 : 0),
    missionComplete: true,
    lastRewardBar: rewardBar ?? career.lastRewardBar,
  });
}

export type CareerSnapshot = {
  level: number;
  rank: CareerRank;
  current: CareerLevelDef;
  next: CareerLevelDef | null;
  context: string;
  earned: number;
  target: number;
  remaining: number;
  percent: number;
  trades: number;
  tradesNeeded: number;
  complete: boolean;
  xp: number;
  gates: ReturnType<typeof unlocks>;
};

export function careerSnapshot(career: CareerSave): CareerSnapshot {
  const level = clampLevel(career.careerLevel);
  const current = levelByNumber(level);
  const target = requiredXp(level);
  const earned = level >= MAX_LEVEL ? target : Math.min(target, Math.max(0, career.levelXp));
  const complete = level >= MAX_LEVEL;
  return {
    level,
    rank: rankFor(level),
    current,
    next: complete ? null : levelByNumber(level + 1),
    context: levelContext(current),
    earned,
    target,
    remaining: complete ? 0 : Math.max(0, target - earned),
    percent: complete ? 100 : (earned / target) * 100,
    trades: Math.max(0, career.practiceTrades),
    tradesNeeded: requiredTrades(level),
    complete,
    xp: Math.max(0, career.xp),
    gates: unlocks(level),
  };
}

export function floorTask(level: number): string {
  const gates = unlocks(clampLevel(level));
  const side = gates.short ? 'LONG of SHORT' : 'LONG';
  const order = gates.limit ? 'market of limit' : 'market';
  const leverage = gates.leverage5 ? '1×, 2× of 5×' : gates.leverage2 ? '1× of 2×' : '1×';
  return `Vrije sessie. Je handelt ${side} met een ${order} order op ${leverage}. Entry is de prijs die jij kiest. Zet risk en een stop vóór de fill, houd de size binnen dat risk, en schrijf een journal. Short opent op level 5, 2× op level 7, limit op level 10, 5× op level 12.`;
}

export function assertFloorOrder(
  level: number,
  order: { side: Side; kind: 'market' | 'limit'; leverage: number },
) {
  const gates = unlocks(clampLevel(level));
  if (order.side === 'short' && !gates.short) throw new Error('Short unlocks at level 5.');
  if (order.kind === 'limit' && !gates.limit) throw new Error('Limit orders unlock at level 10.');
  if (order.leverage === 5 && !gates.leverage5) throw new Error('5× unlocks at level 12.');
  if (order.leverage > 1 && !gates.leverage2) throw new Error('Leverage above 1× unlocks at level 7.');
}

export function levelState(careerLevel: number, row: number): 'done' | 'current' | 'locked' {
  if (row < careerLevel) return 'done';
  if (row === careerLevel) return 'current';
  return 'locked';
}
