import { marketData, type Candle, type ScenarioSpec } from '../engine/market';
import { createBook, parseBook, type Book } from '../engine/session';

export const FLOOR_SPEC: ScenarioSpec = {
  id: 'floor',
  seed: 42,
  hiddenStart: '2016-03-04T00:00:00Z',
  priceScale: 0.77,
  startCents: 6_400_000,
  segments: [
    { regime: 'chop', bars: 40 },
    { regime: 'trend', bars: 80 },
    { regime: 'range', bars: 40 },
    { regime: 'crash', bars: 24 },
    { regime: 'trend', bars: 56 },
  ],
};

export const FLOOR_START = 48;
const KEY = 'trading-academy.floor.v1';

export function floorCandles(): Candle[] {
  return marketData.load(FLOOR_SPEC);
}

export function loadFloor(): Book {
  if (typeof localStorage === 'undefined') return createBook(FLOOR_START);
  return parseBook(localStorage.getItem(KEY), FLOOR_START);
}

export function saveFloor(book: Book) {
  localStorage.setItem(KEY, JSON.stringify(book));
}

export function clearFloor() {
  localStorage.removeItem(KEY);
}
