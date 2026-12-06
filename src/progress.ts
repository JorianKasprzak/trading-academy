import { DRILL_ORDER, type DrillId } from './content/drills';
import { SCENARIOS } from './content/scenarios';

export const PASS_SCORE = 60;
const KEY = 'trading-academy.v1';

export type ScenarioResult = {
  score: number;
  r: number;
  passed: boolean;
};

export type Progress = {
  drills: Partial<Record<DrillId, true>>;
  scenarios: Partial<Record<string, ScenarioResult>>;
};

export function emptyProgress(): Progress {
  return { drills: {}, scenarios: {} };
}

export function loadProgress(): Progress {
  if (typeof localStorage === 'undefined') return emptyProgress();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyProgress();
    const parsed = JSON.parse(raw) as Partial<Progress>;
    return {
      drills: parsed.drills ?? {},
      scenarios: parsed.scenarios ?? {},
    };
  } catch {
    return emptyProgress();
  }
}

export function saveProgress(progress: Progress) {
  localStorage.setItem(KEY, JSON.stringify(progress));
}

export function clearProgress() {
  localStorage.removeItem(KEY);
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
