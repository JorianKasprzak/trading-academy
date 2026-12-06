import { MAX_LEVEL } from './career';
import { describe, it, expect } from 'vitest';
import { LessonMarket, syncMarket, playerMarket } from './scenarios';
import { initialPlayer, buy } from './trading';
import { breakoutGuide, EPISODE_TICKS } from './scenario-v3';
const stage = (level: number) => ({
  tick: 720,
  version: 3,
  level,
  anchor: 6400000,
});
describe('evolving lesson market', () => {
  it('level 3 clearly breaks resistance, retests, continues, and sometimes fails', () => {
    const s = stage(3),
      m = new LessonMarket([s]);
    const guide = breakoutGuide(s, 720)! * 100;
    expect(m.getLatestPrice(840)).toBeGreaterThan(guide + 60000);
    expect(Math.abs(m.getLatestPrice(870) - guide)).toBeLessThan(4000);
    expect(m.getLatestPrice(900)).toBeGreaterThan(guide + 50000);
    const failed = 720 + 2 * EPISODE_TICKS,
      failedGuide = breakoutGuide(s, failed)! * 100;
    expect(m.getLatestPrice(failed + 180)).toBeLessThan(failedGuide - 40000);
    const peak = m.getCandles(845).at(-1)!.volume,
      quiet = m.getCandles(785).at(-1)!.volume;
    expect(peak).toBeGreaterThan(quiet * 4);
  });
  it('levels 4–27 carry prices forward rather than resetting to the anchor', () => {
    for (let level = 4; level < MAX_LEVEL; level++) {
      const m = new LessonMarket([stage(level)]);
      const endpoints = Array.from({ length: 8 }, (_, i) =>
        m.getLatestPrice(720 + i * 240),
      );
      expect(new Set(endpoints).size).toBe(8);
      expect(Math.abs(endpoints[1] - endpoints[0])).toBeGreaterThan(1000);
      for (let i = 1; i <= 8; i++)
        expect(
          Math.abs(
            m.getLatestPrice(720 + i * 240) - m.getLatestPrice(719 + i * 240),
          ),
        ).toBeLessThan(15000);
    }
  });
  it('level 7 produces a directional move and a different following episode', () => {
    const m = new LessonMarket([stage(7)]);
    expect(
      Math.abs(m.getLatestPrice(960) - m.getLatestPrice(720)),
    ).toBeGreaterThan(100000);
    const first = Array.from(
      { length: 9 },
      (_, i) => m.getLatestPrice(720 + i * 30) - m.getLatestPrice(720),
    );
    const second = Array.from(
      { length: 9 },
      (_, i) => m.getLatestPrice(960 + i * 30) - m.getLatestPrice(960),
    );
    expect(second).not.toEqual(first);
  });
  it('migrates an existing flat level 7 player without rewriting history or balances', () => {
    const p = {
      ...initialPlayer('old', 'Beginner'),
      careerLevel: 7,
      marketStages: [{ ...stage(7), version: 2 }],
    };
    const old = playerMarket(p),
      next = syncMarket(p, 1200);
    expect(next.marketStages).toHaveLength(2);
    expect(next.marketStages?.at(-1)?.version).toBe(3);
    expect(next.cash).toBe(p.cash);
    expect(next.xp).toBe(p.xp);
    expect(playerMarket(next).getCandles(1199)).toEqual(old.getCandles(1199));
    expect(playerMarket(next).getLatestPrice(1200)).toBe(
      old.getLatestPrice(1200),
    );
    expect(syncMarket(next, 1201)).toBe(next);
    const open = buy(p, 1000000, old.getLatestPrice(1000), 1000, 'legacy');
    expect(syncMarket(open, 1200)).toBe(open);
  });
  it('keeps both candle timeframes, executions and reloads consistent at every level', () => {
    for (let level = 3; level < MAX_LEVEL; level++) {
      const s = stage(level),
        m = new LessonMarket([s]),
        reload = new LessonMarket(JSON.parse(JSON.stringify([s])));
      for (const tick of [721, 899, 960, 1400, 20000])
        for (const timeframe of [1, 5]) {
          const c = m.getCandles(tick, timeframe).at(-1)!;
          expect(c.close).toBe(m.getLatestPrice(tick) / 100);
          expect(c.high).toBeGreaterThanOrEqual(c.close);
          expect(c.low).toBeLessThanOrEqual(c.close);
          expect(reload.getLatestPrice(tick)).toBe(m.getLatestPrice(tick));
        }
    }
  });
});
