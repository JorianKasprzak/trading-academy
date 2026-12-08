import { afterEach, describe, expect, it, vi } from 'vitest';
import { PROGRESS_KEY, clearProgress, loadProgress, saveProgress } from './progress';

function installStorage() {
  const store = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
  });
  return store;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('progress migration', () => {
  it('keeps a v1 save and does not invent XP', () => {
    const store = installStorage();
    store.set(
      'trading-academy.v1',
      JSON.stringify({
        drills: { s1: true, s2: true, other: true },
        scenarios: {
          'btc-01': { score: 80, r: 1.2, passed: true },
          'btc-02': { score: 'nope' },
        },
      }),
    );
    const progress = loadProgress();
    expect(progress.version).toBe(2);
    expect(progress.drills).toEqual({ s1: true, s2: true });
    expect(progress.scenarios['btc-01']).toEqual({ score: 80, r: 1.2, passed: true });
    expect(progress.scenarios['btc-02']).toBeUndefined();
    expect(progress.career.careerLevel).toBe(1);
    expect(progress.career.xp).toBe(0);
    expect(store.get(PROGRESS_KEY)).toContain('"s1":true');
    const again = loadProgress();
    expect(again.drills.s2).toBe(true);
    expect(again.career.xp).toBe(0);
  });

  it('prefers v2 and still reads a legacy XP total into a level', () => {
    installStorage();
    saveProgress({
      version: 2,
      drills: { s3: true },
      scenarios: {},
      career: {
        careerLevel: 4,
        xp: 120,
        levelXp: 20,
        practiceTrades: 1,
        missionComplete: true,
        lastRewardBar: 8,
      },
      awardedDrills: {},
      awardedScenarios: {},
      awardedTrades: [],
    });
    localStorage.setItem('trading-academy.v1', JSON.stringify({ drills: { s1: true }, scenarios: {}, xp: 5000 }));
    const progress = loadProgress();
    expect(progress.career.careerLevel).toBe(4);
    expect(progress.drills.s3).toBe(true);
    expect(progress.drills.s1).toBeUndefined();
    clearProgress();
    localStorage.setItem('trading-academy.v2', JSON.stringify({ xp: 500, drills: { s4: true } }));
    const legacy = loadProgress();
    expect(legacy.drills.s4).toBe(true);
    expect(legacy.career.careerLevel).toBe(3);
    expect(legacy.career.xp).toBe(500);
  });
});
