import { marketData, type Candle, type ScenarioSpec } from '../engine/market';
import type { Side } from '../engine/trading';

export type ScenarioContent = ScenarioSpec & {
  title: string;
  blurb: string;
  warmup: number;
  side: Side;
  goal: string;
};

const hidden = (month: number): string =>
  `2018-${String(month).padStart(2, '0')}-11T00:00:00Z`;

export const SCENARIOS: ScenarioContent[] = [
  {
    id: 'btc-01',
    title: 'Rustige uptrend',
    blurb: 'Kalme trend. Long, stop onder de recente swing.',
    side: 'long',
    goal: 'stop onder de recente swing low, target minstens 1,5R, risk 0,5% of 1%.',
    warmup: 36,
    seed: 5,
    hiddenStart: hidden(1),
    priceScale: 0.41,
    startCents: 8_200_000,
    segments: [
      { regime: 'chop', bars: 28 },
      { regime: 'trend', bars: 92 },
    ],
  },
  {
    id: 'btc-02',
    title: 'Pullback in een trend',
    blurb: 'De trend blijft. De dip is niet automatisch een entry.',
    side: 'long',
    goal: 'wacht de dip af, stop onder de swing low, target minstens 2R.',
    warmup: 36,
    seed: 1102,
    hiddenStart: hidden(2),
    priceScale: 0.47,
    startCents: 7_600_000,
    segments: [
      { regime: 'trend', bars: 40 },
      { regime: 'chop', bars: 18 },
      { regime: 'trend', bars: 62 },
    ],
  },
  {
    id: 'btc-03',
    title: 'Range na een rally',
    blurb: 'Na de move komt een range. Chase de high niet.',
    side: 'long',
    goal: 'geen chase van de high. Stop onder de range, target minstens 1,5R.',
    warmup: 36,
    seed: 1103,
    hiddenStart: hidden(3),
    priceScale: 0.53,
    startCents: 6_900_000,
    segments: [
      { regime: 'trend', bars: 34 },
      { regime: 'range', bars: 86 },
    ],
  },
  {
    id: 'btc-04',
    title: 'Valse breakout',
    blurb: 'Een uitbraak die terug de range in valt.',
    side: 'long',
    goal: 'stop voorbij de valse uitbraak, target terug in de range, minstens 1,5R.',
    warmup: 40,
    seed: 1104,
    hiddenStart: hidden(4),
    priceScale: 0.58,
    startCents: 7_100_000,
    segments: [
      { regime: 'range', bars: 48 },
      { regime: 'trend', bars: 16 },
      { regime: 'range', bars: 56 },
    ],
  },
  {
    id: 'btc-05',
    title: 'Hoge volatiliteit',
    blurb: 'Grote candles. Een krappe stop overleeft dit niet.',
    side: 'long',
    goal: 'stop ruimer dan de laatste candle ranges, target minstens 1,5R.',
    warmup: 30,
    seed: 1105,
    hiddenStart: hidden(5),
    priceScale: 0.64,
    startCents: 8_800_000,
    segments: [
      { regime: 'crash', bars: 18 },
      { regime: 'trend', bars: 22 },
      { regime: 'crash', bars: 24 },
      { regime: 'range', bars: 46 },
    ],
  },
  {
    id: 'btc-06',
    title: 'Crash en bounce',
    blurb: 'Eerst de val, dan een herstel. De stop hoort bij de invalidatie.',
    side: 'long',
    goal: 'stop onder de crash-low, target op het herstel, minstens 1,5R.',
    warmup: 32,
    seed: 1106,
    hiddenStart: hidden(6),
    priceScale: 0.72,
    startCents: 9_400_000,
    segments: [
      { regime: 'trend', bars: 28 },
      { regime: 'crash', bars: 36 },
      { regime: 'trend', bars: 56 },
    ],
  },
  {
    id: 'btc-07',
    title: 'Stille chop',
    blurb: 'Weinig beweging. De meeste stops hier zijn ruis.',
    side: 'long',
    goal: 'stop buiten de chop, niet in de ruis. Target minstens 2R.',
    warmup: 36,
    seed: 1107,
    hiddenStart: hidden(7),
    priceScale: 0.36,
    startCents: 6_400_000,
    segments: [{ regime: 'chop', bars: 120 }],
  },
  {
    id: 'btc-08',
    title: 'Breakout uit een range',
    blurb: 'De range breekt. Een late chase heeft een slechte R.',
    side: 'long',
    goal: 'stop terug in de range, target minstens 2R. Geen late chase.',
    warmup: 48,
    seed: 1108,
    hiddenStart: hidden(8),
    priceScale: 0.81,
    startCents: 7_300_000,
    segments: [
      { regime: 'range', bars: 58 },
      { regime: 'trend', bars: 70 },
    ],
  },
  {
    id: 'btc-09',
    title: 'Trend die afzwakt',
    blurb: 'De drift wordt vlak. Een oud plan blijft niet vanzelf geldig.',
    side: 'long',
    goal: 'stop onder de laatste hogere low, target bescheiden, minstens 1,5R.',
    warmup: 40,
    seed: 1109,
    hiddenStart: hidden(9),
    priceScale: 0.9,
    startCents: 6_600_000,
    segments: [
      { regime: 'trend', bars: 64 },
      { regime: 'range', bars: 28 },
      { regime: 'chop', bars: 28 },
    ],
  },
  {
    id: 'btc-10',
    title: 'Scherpe dip',
    blurb: 'Een snelle val. Niet elke dip is een koop.',
    side: 'short',
    goal: 'de stop moet BOVEN de recente swing high. Target minstens 1,5R lager.',
    warmup: 36,
    seed: 1110,
    hiddenStart: hidden(10),
    priceScale: 1.04,
    startCents: 8_100_000,
    segments: [
      { regime: 'trend', bars: 36 },
      { regime: 'crash', bars: 22 },
      { regime: 'range', bars: 62 },
    ],
  },
  {
    id: 'btc-11',
    title: 'Snelle rally',
    blurb: 'De prijs loopt weg. Size blijft een percentage, geen gevoel.',
    side: 'long',
    goal: 'stop onder de swing, size via % risk, target minstens 1,5R.',
    warmup: 24,
    seed: 1111,
    hiddenStart: hidden(11),
    priceScale: 0.45,
    startCents: 5_800_000,
    segments: [
      { regime: 'chop', bars: 18 },
      { regime: 'trend', bars: 100 },
    ],
  },
  {
    id: 'btc-12',
    title: 'Herstel na een crash',
    blurb: 'Eerst schade, dan een herstel. De stop definieert 1R.',
    side: 'long',
    goal: 'stop onder het herstel, 1R is die afstand, target minstens 2R.',
    warmup: 40,
    seed: 1112,
    hiddenStart: hidden(12),
    priceScale: 0.67,
    startCents: 9_100_000,
    segments: [
      { regime: 'crash', bars: 42 },
      { regime: 'chop', bars: 16 },
      { regime: 'trend', bars: 62 },
    ],
  },
];

export type VisibleScenario = {
  id: string;
  title: string;
  blurb: string;
  warmup: number;
  candles: Candle[];
};

export function presentScenario(scenario: ScenarioContent): VisibleScenario {
  return {
    id: scenario.id,
    title: scenario.title,
    blurb: scenario.blurb,
    warmup: scenario.warmup,
    candles: marketData.load(scenario),
  };
}

export function scenarioById(id: string): ScenarioContent | undefined {
  return SCENARIOS.find((scenario) => scenario.id === id);
}

export function scenarioTask(scenario: ScenarioContent, entryCents: number, formatUsd: (cents: number) => string): string {
  const direction = scenario.side === 'short' ? 'SHORT' : 'LONG';
  return `Je plant een ${direction}. Entry rond ${formatUsd(entryCents)} (market op de volgende open, spread inbegrepen). Doel: ${scenario.goal}`;
}
