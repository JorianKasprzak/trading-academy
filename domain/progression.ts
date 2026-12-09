import { beginnerLessons } from './beginner-lessons';
import {
  advance,
  MAX_LEVEL,
  normalizePlayer,
  levelOf,
  requiredXp,
  requiredTrades,
} from './career';
import type { Player } from './trading';
import { curriculum, type CourseModule } from './curriculum';
import { correctAnswer } from './mission-rules';
export const lessons: Pick<
  CourseModule,
  'id' | 'level' | 'title' | 'tag' | 'description' | 'reward'
>[] = [
  {
    id: 'zones',
    level: 2,
    title: 'Support & resistance',
    tag: 'READ THE MARKET',
    description: 'Find areas where price has repeatedly reacted.',
    reward: 0,
  },
  {
    id: 'volume',
    level: 3,
    title: 'Volume & participation',
    tag: 'LOOK BENEATH PRICE',
    description: 'Compare activity behind a move with the surrounding candles.',
    reward: 0,
  },
  {
    id: 'risk',
    level: 4,
    title: 'Position sizing',
    tag: 'PROTECT YOUR CAPITAL',
    description: 'Size a simulated position from a defined loss budget.',
    reward: 0,
  },
  ...curriculum,
];
for (const lesson of lessons) {
  const copy = beginnerLessons[lesson.id];
  if (copy) {
    lesson.title = copy.title;
    lesson.description = copy.concepts[0];
    lesson.tag = 'STEP BY STEP';
  }
}
export { MAX_LEVEL };
export type LessonId = (typeof lessons)[number]['id'];
export function progression(input: number | Player) {
  const p = typeof input === 'number' ? null : normalizePlayer(input);
  const level = p
      ? levelOf(p)
      : Math.min(MAX_LEVEL, Math.floor((input as number) / 250) + 1),
    target = requiredXp(level),
    earned = Math.min(target, p?.levelXp || 0);
  return {
    level,
    floor: 0,
    ceiling: target,
    earned,
    remaining: level >= MAX_LEVEL ? 0 : Math.max(0, target - earned),
    percent: level >= MAX_LEVEL ? 100 : (earned / target) * 100,
    complete: level >= MAX_LEVEL,
    requiredTrades: requiredTrades(level),
    trades: p?.practiceTrades || 0,
    next: lessons.find((l) => l.level === level + 1),
    current: lessons.find((l) => l.level === level),
  };
}
export function completeLesson(
  player: Player,
  lessonId: LessonId,
  answer: number[],
): Player {
  const lesson = lessons.find((l) => l.id === lessonId);
  if (
    !lesson ||
    !player.missionComplete ||
    progression(player).level < lesson.level
  )
    throw new Error('Complete the previous mission to unlock this chapter.');
  if (player.completedLessons?.includes(lessonId)) return player;
  const valid = correctAnswer(lessonId, answer);
  if (!valid)
    throw new Error(
      'Look at the example again. Your selection does not match this exercise yet.',
    );
  return advance({
    ...normalizePlayer(player),
    completedLessons: [...(player.completedLessons || []), lessonId],
  });
}
