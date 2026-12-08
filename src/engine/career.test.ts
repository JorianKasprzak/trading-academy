import { describe, expect, it } from 'vitest';
import { CAREER_LEVELS, levelContext } from '../content/careerLevels';
import { emptyProgress, awardDrill, awardFloorTrade, awardScenario } from '../progress';
import type { Trade } from './trading';
import {
  MAX_LEVEL,
  advanceCareer,
  assertFloorOrder,
  careerSnapshot,
  countsAsPractice,
  drillProcess,
  emptyCareer,
  floorProcess,
  floorTask,
  rankFor,
  requiredTrades,
  requiredXp,
  tradeXpRate,
  unlocks,
  xpFromProcess,
} from './career';

const LESSON_IDS = [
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
  'margin_modes',
  'sweeps',
  'squeezes',
  'open_interest',
  'crowding',
  'vwap',
  'anchored_vwap',
  'divergence',
  'hidden_divergence',
  'multi_timeframe',
  'smc',
  'ict',
  'daily_risk',
  'trade_management',
  'strategy_lab',
  'platform_risk',
  'advanced_plan',
];

function trade(patch: Partial<Trade> & { id: string }): Trade {
  return {
    quantity: 1_000_000,
    entry: 5_000_000,
    entryFee: 25,
    cost: 50_000,
    tick: 10,
    side: 'long',
    leverage: 1,
    margin: 50_000,
    checkedTick: 10,
    equityAtEntry: 1_000_000,
    stopLoss: 4_900_000,
    takeProfit: 5_200_000,
    plan: 'journal: stop stond voor de entry',
    riskPercent: 1,
    sizedByRisk: true,
    exit: 5_100_000,
    exitFee: 25,
    pnl: 400,
    exitTick: 12,
    exitReason: 'manual',
    xp: 0,
    ...patch,
  };
}

describe('career levels', () => {
  it('ports 44 levels, the original lesson order, and a rank for every level', () => {
    expect(CAREER_LEVELS).toHaveLength(MAX_LEVEL);
    expect(CAREER_LEVELS.map((level) => level.id)).toEqual(['first', ...LESSON_IDS, 'complete']);
    for (let level = 1; level <= MAX_LEVEL; level++) {
      expect(rankFor(level).from).toBeLessThanOrEqual(level);
      expect(rankFor(level).to).toBeGreaterThanOrEqual(level);
      const row = CAREER_LEVELS[level - 1];
      expect(levelContext(row)).toMatch(row.side === 'short' ? /SHORT/ : /LONG/);
      expect(levelContext(row)).toMatch(/Entry:/);
      expect(levelContext(row)).toMatch(/Doe:/);
    }
    expect(rankFor(1).title).toBe('Spot');
    expect(rankFor(5).title).toBe('Short');
    expect(rankFor(7).title).toBe('Leverage');
    expect(rankFor(12).title).toBe('Foundation');
    expect(rankFor(27).title).toBe('Advanced');
    expect(rankFor(44).title).toBe('Course complete');
  });

  it('keeps the original XP curve and practice counts', () => {
    expect(requiredXp(1)).toBe(50);
    expect(requiredXp(2)).toBe(80);
    expect(requiredXp(26)).toBeGreaterThan(requiredXp(2));
    expect(requiredTrades(1)).toBe(1);
    expect(requiredTrades(4)).toBe(2);
    expect(requiredTrades(5)).toBe(3);
    expect(requiredTrades(11)).toBe(4);
    expect(requiredTrades(43)).toBe(6);
    expect(tradeXpRate(1)).toEqual({ base: 35, bonus: 15 });
    expect(tradeXpRate(26).base).toBeGreaterThan(tradeXpRate(2).base);
  });

  it('unlocks short, leverage and limit orders on the original levels', () => {
    expect(unlocks(1)).toEqual({ short: false, leverage2: false, limit: false, leverage5: false });
    expect(unlocks(5).short).toBe(true);
    expect(unlocks(6).leverage2).toBe(false);
    expect(unlocks(7).leverage2).toBe(true);
    expect(unlocks(9).limit).toBe(false);
    expect(unlocks(10).limit).toBe(true);
    expect(unlocks(11).leverage5).toBe(false);
    expect(unlocks(12).leverage5).toBe(true);
    expect(CAREER_LEVELS.find((level) => level.level === 5)?.unlock).toBe('Short');
    expect(CAREER_LEVELS.find((level) => level.level === 7)?.unlock).toBe('Leverage 2×');
    expect(CAREER_LEVELS.find((level) => level.level === 10)?.unlock).toBe('Limit orders');
    expect(CAREER_LEVELS.find((level) => level.level === 12)?.unlock).toBe('Leverage 5×');
    expect(() => assertFloorOrder(1, { side: 'short', kind: 'market', leverage: 1 })).toThrow(/level 5/);
    expect(() => assertFloorOrder(6, { side: 'long', kind: 'market', leverage: 2 })).toThrow(/level 7/);
    expect(() => assertFloorOrder(9, { side: 'long', kind: 'limit', leverage: 1 })).toThrow(/level 10/);
    expect(() => assertFloorOrder(11, { side: 'long', kind: 'market', leverage: 5 })).toThrow(/level 12/);
    expect(() => assertFloorOrder(1, { side: 'long', kind: 'market', leverage: 1 })).not.toThrow();
    expect(floorTask(1)).toMatch(/Je handelt LONG met een market order op 1×/);
    expect(floorTask(12)).toMatch(/LONG of SHORT/);
    expect(floorTask(12)).toMatch(/limit/);
    expect(floorTask(12)).toMatch(/5×/);
  });
});

describe('process XP', () => {
  it('pays process more than PnL and nothing for a bare win', () => {
    const loss = xpFromProcess(4, { risk: 30, plan: 25, execution: 15, review: 15, outcome: 0 }, false);
    const win = xpFromProcess(4, { risk: 30, plan: 25, execution: 15, review: 15, outcome: 15 }, false);
    expect(loss).toBeGreaterThan(0);
    expect(win).toBeGreaterThan(loss);
    expect(win - loss).toBeLessThan(loss);
    expect(xpFromProcess(4, { risk: 0, plan: 0, execution: 0, review: 0, outcome: 15 }, false)).toBe(0);
    const thin = xpFromProcess(4, { risk: 0, plan: 0, execution: 15, review: 0, outcome: 15 }, false);
    expect(thin).toBeGreaterThan(0);
    expect(thin).toBeLessThan(loss);
  });

  it('keeps the 50 XP floor for a first real process action', () => {
    expect(xpFromProcess(1, drillProcess('s1'), true)).toBe(50);
    expect(xpFromProcess(1, { risk: 0, plan: 0, execution: 15, review: 0, outcome: 0 }, true)).toBeLessThan(50);
  });

  it('does not level up on XP alone', () => {
    const stuck = advanceCareer({ ...emptyCareer(), levelXp: 1000, xp: 1000, practiceTrades: 0 });
    expect(stuck.careerLevel).toBe(1);
    const up = advanceCareer({ ...emptyCareer(), levelXp: 50, xp: 50, practiceTrades: 1 });
    expect(up.careerLevel).toBe(2);
    expect(up.levelXp).toBe(0);
    expect(up.practiceTrades).toBe(0);
  });

  it('filters practice the way the original close() did', () => {
    expect(countsAsPractice(5, { side: 'long', leverage: 1, stopLoss: 1 })).toBe(false);
    expect(countsAsPractice(5, { side: 'short', leverage: 1, stopLoss: 1 })).toBe(true);
    expect(countsAsPractice(7, { side: 'long', leverage: 1, stopLoss: 1 })).toBe(false);
    expect(countsAsPractice(7, { side: 'long', leverage: 2, stopLoss: 1 })).toBe(true);
    expect(countsAsPractice(27, { side: 'long', leverage: 1 })).toBe(false);
    expect(countsAsPractice(27, { side: 'long', leverage: 1, stopLoss: 1 })).toBe(true);
    expect(floorProcess({ cost: 100, holdBars: 3, liquidated: false, riskSet: true, sizedByRisk: true, stopPlaced: true, targetPlaced: true, journal: true, pnl: 1 })).toBeNull();
    expect(floorProcess({ cost: 50_000, holdBars: 0, liquidated: false, riskSet: true, sizedByRisk: true, stopPlaced: true, targetPlaced: true, journal: true, pnl: 1 })).toBeNull();
    expect(floorProcess({ cost: 50_000, holdBars: 2, liquidated: true, riskSet: true, sizedByRisk: true, stopPlaced: true, targetPlaced: true, journal: true, pnl: -1 })).toBeNull();
  });
});

describe('awards', () => {
  it('levels up from drill S1 and does not pay the drill twice', () => {
    const once = awardDrill(emptyProgress(), 's1');
    expect(once.drills.s1).toBe(true);
    expect(once.career.careerLevel).toBe(2);
    expect(once.career.xp).toBe(50);
    expect(once.career.levelXp).toBe(0);
    expect(careerSnapshot(once.career).rank.title).toBe('Spot');
    const twice = awardDrill(once, 's1');
    expect(twice.career.xp).toBe(50);
    expect(twice.career.careerLevel).toBe(2);
  });

  it('counts a short at level 5 and ignores a long, a same-bar close and a fast second close', () => {
    let progress = emptyProgress();
    progress = {
      ...progress,
      career: { ...progress.career, careerLevel: 5, missionComplete: true },
    };
    progress = awardFloorTrade(progress, trade({ id: 'long', side: 'long' }));
    expect(progress.career.practiceTrades).toBe(0);
    expect(progress.career.levelXp).toBeGreaterThan(0);
    const xpAfterLong = progress.career.xp;
    progress = awardFloorTrade(progress, trade({ id: 'dust', cost: 100, exitTick: 40, tick: 30 }));
    progress = awardFloorTrade(progress, trade({ id: 'same', exitTick: 50, tick: 50 }));
    progress = awardFloorTrade(
      progress,
      trade({ id: 'liq', exitReason: 'liquidation', pnl: -500, exitTick: 60, tick: 40 }),
    );
    expect(progress.career.xp).toBe(xpAfterLong);
    progress = awardFloorTrade(
      progress,
      trade({
        id: 'short',
        side: 'short',
        stopLoss: 5_200_000,
        takeProfit: 4_700_000,
        exitTick: 20,
        tick: 14,
        pnl: -10,
      }),
    );
    expect(progress.career.practiceTrades).toBe(1);
    const afterShort = progress.career.xp;
    progress = awardFloorTrade(
      progress,
      trade({ id: 'churn', side: 'short', stopLoss: 5_200_000, exitTick: 21, tick: 16, pnl: 10 }),
    );
    expect(progress.career.xp).toBe(afterShort);
  });

  it('gives a losing process trade more XP than a win that skipped risk and the journal', () => {
    const level = {
      ...emptyProgress(),
      career: { ...emptyProgress().career, careerLevel: 4, missionComplete: true },
    };
    const disciplined = awardFloorTrade(
      level,
      trade({ id: 'plan', pnl: -20, exit: 4_900_000, exitTick: 14, tick: 10 }),
    );
    const lucky = awardFloorTrade(
      level,
      trade({
        id: 'lucky',
        pnl: 900,
        riskPercent: undefined,
        sizedByRisk: false,
        stopLoss: undefined,
        takeProfit: undefined,
        plan: '',
        exitTick: 14,
        tick: 10,
      }),
    );
    expect(disciplined.career.xp).toBeGreaterThan(lucky.career.xp);
    expect(lucky.career.xp).toBeGreaterThan(0);
  });

  it('turns a scenario score into XP once per improvement', () => {
    const parts = { risk: 30, plan: 25, execution: 15, review: 15, outcome: 0 };
    const first = awardScenario(emptyProgress(), 'btc-01', 'long', parts, { score: 85, r: 0.2, passed: true });
    expect(first.scenarios['btc-01']?.passed).toBe(true);
    expect(first.career.xp).toBe(50);
    expect(first.career.careerLevel).toBe(2);
    const again = awardScenario(first, 'btc-01', 'long', parts, { score: 90, r: 0.4, passed: true });
    expect(again.career.xp).toBe(first.career.xp);
    expect(again.scenarios['btc-01']?.score).toBe(90);
  });
});
