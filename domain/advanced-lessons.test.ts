import { it, expect } from 'vitest';
import { advancedLessons } from './advanced-lessons';
import { lessonOrder, MAX_LEVEL, normalizePlayer } from './career';
import { lessons, progression, completeLesson } from './progression';
import { initialPlayer, buy, close } from './trading';
import { correctAnswer } from './mission-rules';
import { beginnerLessons } from './beginner-lessons';
it('keeps old lesson levels and graduates after the full expansion', () => {
  expect(lessons.find((l) => l.id === 'final')?.level).toBe(26);
  expect(lessons.find((l) => l.id === 'margin_modes')?.level).toBe(27);
  expect(MAX_LEVEL).toBe(44);
  expect(new Set(lessonOrder).size).toBe(lessonOrder.length);
  const graduate = {
    ...initialPlayer('graduate', 'Beginner'),
    careerLevel: 27,
    missionComplete: true,
    completedLessons: lessonOrder.slice(0, 25),
  };
  expect(progression(graduate).complete).toBe(false);
  expect(progression(graduate).current?.id).toBe('margin_modes');
  expect(
    completeLesson(graduate, 'margin_modes', [100, 1000]).careerLevel,
  ).toBe(27);
});
it('each advanced exercise has matching answer fields and simple/deep content', () => {
  for (const chapter of advancedLessons) {
    expect(chapter.fields).toHaveLength(chapter.answer.length);
    expect(chapter.answer.length).toBeLessThanOrEqual(3);
    expect(correctAnswer(chapter.id, chapter.answer)).toBe(true);
    expect(beginnerLessons[chapter.id].practice).toHaveLength(3);
    expect(chapter.deep.length).toBeGreaterThanOrEqual(2);
  }
});
it('advanced mission credit requires a stop while ordinary XP is preserved', () => {
  const p = {
    ...initialPlayer('advanced', 'Beginner'),
    careerLevel: 27,
    missionComplete: true,
    completedLessons: ['margin_modes'],
  };
  const noStop = close(buy(p, 1000000, 6400000, 100, 'one'), 6400000, 120);
  expect(noStop.lastTradeXp).toBeGreaterThan(0);
  expect(noStop.practiceTrades).toBe(0);
  const withStop = close(
    buy(p, 1000000, 6400000, 100, 'two', 'long', 1, '', 6300000),
    6400000,
    120,
  );
  expect(withStop.practiceTrades).toBe(1);
});

it('does not count pre-expansion graduation trades as advanced risk practice', () => {
  const old = {
    ...initialPlayer('old', 'Beginner'),
    careerLevel: 27,
    practiceRulesVersion: 2,
    practiceTrades: 99,
    levelXp: 999,
    xp: 9999,
  };
  const n = normalizePlayer(old);
  expect(n.practiceTrades).toBe(0);
  expect(n.xp).toBe(9999);
  expect(normalizePlayer({ ...n, practiceTrades: 2 }).practiceTrades).toBe(2);
});
