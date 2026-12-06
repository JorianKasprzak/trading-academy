import { advancedLessons } from '../domain/advanced-lessons.ts';
import { writeFileSync, readFileSync } from 'node:fs';
import ts from 'typescript';
async function lessonData(file) {
  const source = readFileSync(new URL(file, import.meta.url), 'utf8').replace(
    /import \{ advancedLessons \} from '.\/advanced-lessons';/,
    `const advancedLessons = ${JSON.stringify(advancedLessons)};`,
  );
  const output = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  return import(
    'data:text/javascript;base64,' + Buffer.from(output).toString('base64')
  );
}
const { beginnerLessons: lessons } = await lessonData(
  '../domain/beginner-lessons.ts',
);
const { deeperLessons: deep } = await lessonData('../domain/deeper-lessons.ts');
const order = [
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
const out = [
  '# PROJECT ALPHA — step-by-step trading course',
  'All practice uses virtual money and simulated prices. Finishing the course does not guarantee profits or readiness for real-money trading.',
  '## Level 1 — Your first purchase',
  'Buy a small amount of BTC, watch its price, then close and review the result.',
  'Lessons award no XP. Eligible practice trades earn 35 XP plus a 15 XP net-win bonus at level 2, increasing with level. The first eligible close earns 50 XP. Hold at least 12 seconds, use at least $100 of simulated exposure, and leave 15 seconds between rewarded closes. Each level also needs its theory check and practice trade count.',
];
order.forEach((k, i) => {
  const x = lessons[k];
  out.push(
    `## Level ${i + 2} — ${x.title}`,
    ...x.concepts,
    '### A simple example',
    x.example,
    '### Practice',
    ...x.practice.map((v, j) => `${j + 1}. ${v}`),
    '### Learn more',
    ...deep[k],
    '### Risk check',
    'Choose a loss budget, define the stop, calculate size including costs, and check the remaining daily budget. In the advanced track, mission trades require an active stop-loss.',
  );
});
out.push(
  `## Level ${order.length + 2} — Course complete`,
  'Keep practicing on new examples and reviewing your decisions.',
  '## Risk controls',
  'Stop-loss and take-profit exits work on spot and unlocked leveraged trades. Set a stop price and choose 0.5%, 1%, 2%, or a custom risk budget. The game sizes BTC including estimated fees. Stops trigger at the first simulated price crossing, including offline catch-up; gaps may cause larger losses. Edit or remove exits while a trade is open.',
  '## Simulator limits',
  'BTC prices remain synthetic. Level-specific scenarios include ranges, volume breakouts and retests, failed moves, and mixed conditions. The game has no live order book, limit-order queue, or ongoing funding charges.',
);
for (const f of ['COURSE_ROADMAP.md', 'public/course-roadmap.md'])
  writeFileSync(f, out.join('\n\n') + '\n');
