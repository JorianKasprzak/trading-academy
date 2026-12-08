import { DRILL_ORDER, type DrillId } from './content/drills';
import { SCENARIOS } from './content/scenarios';
import {
  applyCareerXp,
  countsAsPractice,
  drillProcess,
  emptyCareer,
  floorProcess,
  levelFromLegacyXp,
  REWARD_GAP_BARS,
  xpFromProcess,
  type CareerSave,
  type ProcessParts,
} from './engine/career';
import type { Side, Trade } from './engine/trading';

export const PASS_SCORE = 60;
export const PROGRESS_VERSION = 2;
export const PROGRESS_KEY = 'trading-academy.v2';
const LEGACY_KEY = 'trading-academy.v1';

export type ScenarioResult = {
  score: number;
  r: number;
  passed: boolean;
};

export type Progress = {
  version: 2;
  drills: Partial<Record<DrillId, true>>;
  scenarios: Partial<Record<string, ScenarioResult>>;
  career: CareerSave;
  awardedDrills: Partial<Record<DrillId, true>>;
  awardedScenarios: Partial<Record<string, number>>;
  awardedTrades: string[];
};

export function emptyProgress(): Progress {
  return {
    version: PROGRESS_VERSION,
    drills: {},
    scenarios: {},
    career: emptyCareer(),
    awardedDrills: {},
    awardedScenarios: {},
    awardedTrades: [],
  };
}

function pickDrills(raw: unknown): Progress['drills'] {
  if (!raw || typeof raw !== 'object') return {};
  const source = raw as Record<string, unknown>;
  const drills: Progress['drills'] = {};
  for (const id of DRILL_ORDER) {
    if (source[id] === true) drills[id] = true;
  }
  return drills;
}

function pickScenarios(raw: unknown): Progress['scenarios'] {
  if (!raw || typeof raw !== 'object') return {};
  const scenarios: Progress['scenarios'] = {};
  for (const [id, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!value || typeof value !== 'object') continue;
    const row = value as Partial<ScenarioResult>;
    if (typeof row.score !== 'number' || typeof row.passed !== 'boolean') continue;
    scenarios[id] = {
      score: row.score,
      r: typeof row.r === 'number' ? row.r : 0,
      passed: row.passed,
    };
  }
  return scenarios;
}

function pickCareer(raw: unknown, legacyXp?: number): CareerSave {
  const blank = emptyCareer();
  if (!raw || typeof raw !== 'object') {
    if (typeof legacyXp === 'number' && legacyXp > 0) {
      return { ...blank, xp: legacyXp, careerLevel: levelFromLegacyXp(legacyXp) };
    }
    return blank;
  }
  const row = raw as Partial<CareerSave> & { xp?: number };
  const xp = typeof row.xp === 'number' && row.xp >= 0 ? row.xp : typeof legacyXp === 'number' ? Math.max(0, legacyXp) : 0;
  const careerLevel =
    typeof row.careerLevel === 'number'
      ? Math.min(44, Math.max(1, Math.floor(row.careerLevel)))
      : xp > 0
        ? levelFromLegacyXp(xp)
        : 1;
  return {
    careerLevel,
    xp,
    levelXp: typeof row.levelXp === 'number' && row.levelXp >= 0 ? row.levelXp : 0,
    practiceTrades: typeof row.practiceTrades === 'number' && row.practiceTrades >= 0 ? Math.floor(row.practiceTrades) : 0,
    missionComplete: row.missionComplete === true || xp > 0,
    lastRewardBar: typeof row.lastRewardBar === 'number' ? row.lastRewardBar : null,
  };
}

function pickAwardedDrills(raw: unknown): Progress['awardedDrills'] {
  return pickDrills(raw);
}

function pickAwardedScenarios(raw: unknown): Progress['awardedScenarios'] {
  if (!raw || typeof raw !== 'object') return {};
  const awarded: Progress['awardedScenarios'] = {};
  for (const [id, value] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof value === 'number' && value >= 0) awarded[id] = value;
  }
  return awarded;
}

/** v1 was `{ drills, scenarios }` with no career. Drills and scenarios stay; XP is not invented. */
export function migrateProgress(raw: unknown): Progress {
  const empty = emptyProgress();
  if (!raw || typeof raw !== 'object') return empty;
  const row = raw as Partial<Progress> & { xp?: number };
  return {
    version: PROGRESS_VERSION,
    drills: pickDrills(row.drills),
    scenarios: pickScenarios(row.scenarios),
    career: pickCareer(row.career, typeof row.xp === 'number' ? row.xp : undefined),
    awardedDrills: pickAwardedDrills(row.awardedDrills),
    awardedScenarios: pickAwardedScenarios(row.awardedScenarios),
    awardedTrades: Array.isArray(row.awardedTrades)
      ? row.awardedTrades.filter((id): id is string => typeof id === 'string').slice(-200)
      : [],
  };
}

function storage(): Storage | null {
  return typeof localStorage === 'undefined' ? null : localStorage;
}

export function loadProgress(): Progress {
  const store = storage();
  if (!store) return emptyProgress();
  const current = readKey(store, PROGRESS_KEY);
  if (current) return current;
  const legacy = readKey(store, LEGACY_KEY);
  if (!legacy) return emptyProgress();
  store.setItem(PROGRESS_KEY, JSON.stringify(legacy));
  return legacy;
}

function readKey(store: Storage, key: string): Progress | null {
  try {
    const raw = store.getItem(key);
    if (!raw) return null;
    return migrateProgress(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveProgress(progress: Progress) {
  const store = storage();
  if (!store) return;
  store.setItem(PROGRESS_KEY, JSON.stringify({ ...progress, version: PROGRESS_VERSION }));
}

export function clearProgress() {
  const store = storage();
  if (!store) return;
  store.removeItem(PROGRESS_KEY);
  store.removeItem(LEGACY_KEY);
}

export function drillUnlocked(progress: Progress, id: DrillId): boolean {
  const index = DRILL_ORDER.indexOf(id);
  if (index <= 0) return true;
  return progress.drills[DRILL_ORDER[index - 1]] === true;
}

export function scenarioUnlocked(progress: Progress, id: string): boolean {
  const index = SCENARIOS.findIndex((scenario) => scenario.id === id);
  if (index <= 0) return true;
  return progress.scenarios[SCENARIOS[index - 1].id]?.passed === true;
}

export function markDrill(progress: Progress, id: DrillId): Progress {
  return { ...progress, drills: { ...progress.drills, [id]: true } };
}

export function markScenario(progress: Progress, id: string, result: ScenarioResult): Progress {
  const previous = progress.scenarios[id];
  const keep = previous && previous.score >= result.score ? previous : result;
  return { ...progress, scenarios: { ...progress.scenarios, [id]: keep } };
}

function withXp(progress: Progress, xp: number, practice: boolean, rewardBar: number | null): Progress {
  if (xp <= 0) return progress;
  return { ...progress, career: applyCareerXp(progress.career, xp, practice, rewardBar) };
}

export function awardDrill(progress: Progress, id: DrillId): Progress {
  const marked = markDrill(progress, id);
  if (progress.awardedDrills[id]) return marked;
  const next: Progress = { ...marked, awardedDrills: { ...marked.awardedDrills, [id]: true } };
  const xp = xpFromProcess(progress.career.careerLevel, drillProcess(id), !progress.career.missionComplete);
  const practice = countsAsPractice(progress.career.careerLevel, { side: 'long', leverage: 1, stopLoss: 1 });
  return withXp(next, xp, practice, null);
}

export function awardScenario(
  progress: Progress,
  id: string,
  side: Side,
  parts: ProcessParts,
  result: ScenarioResult,
): Progress {
  const marked = markScenario(progress, id, result);
  const xp = xpFromProcess(progress.career.careerLevel, parts, !progress.career.missionComplete);
  const already = progress.awardedScenarios[id] ?? 0;
  const delta = Math.max(0, xp - already);
  const next: Progress = { ...marked, awardedScenarios: { ...marked.awardedScenarios, [id]: Math.max(already, xp) } };
  const practice =
    already === 0 && delta > 0 && countsAsPractice(progress.career.careerLevel, { side, leverage: 1, stopLoss: 1 });
  return withXp(next, delta, practice, null);
}

const RISK_PRESETS = new Set([0.5, 1, 2]);

export function awardFloorTrade(progress: Progress, trade: Trade): Progress {
  if (progress.awardedTrades.includes(trade.id)) return progress;
  const awardedTrades = [...progress.awardedTrades, trade.id].slice(-200);
  const next: Progress = { ...progress, awardedTrades };
  const gap =
    progress.career.lastRewardBar != null && trade.exitTick - progress.career.lastRewardBar < REWARD_GAP_BARS;
  if (gap) return next;
  const parts = floorProcess({
    cost: trade.cost,
    holdBars: trade.exitTick - trade.tick,
    liquidated: trade.exitReason === 'liquidation',
    riskSet: trade.riskPercent != null && RISK_PRESETS.has(trade.riskPercent),
    sizedByRisk: trade.sizedByRisk === true,
    stopPlaced: trade.stopLoss != null,
    targetPlaced: trade.takeProfit != null,
    journal: (trade.plan ?? trade.note ?? '').trim().length >= 8,
    pnl: trade.pnl,
  });
  if (!parts) return next;
  const xp = xpFromProcess(progress.career.careerLevel, parts, !progress.career.missionComplete);
  const practice = countsAsPractice(progress.career.careerLevel, trade);
  return withXp(next, xp, practice, xp > 0 ? trade.exitTick : null);
}
