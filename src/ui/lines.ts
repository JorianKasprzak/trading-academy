import { liquidationPrice, type Position } from '../engine/trading';
import type { ChartLine } from './CandleChart';

export function positionLines(position: Position | null, extras: ChartLine[] = []): ChartLine[] {
  if (!position) return extras.filter((line) => line.cents !== undefined);
  const liq = liquidationPrice(position);
  return [
    { id: 'entry', cents: position.entry, color: '#e2a122', title: 'Entry' },
    { id: 'stop', cents: position.stopLoss, color: '#d4775b', title: 'Stop', draggable: true },
    { id: 'target', cents: position.takeProfit, color: '#8fbf7f', title: 'Target', draggable: true },
    { id: 'liq', cents: liq ?? undefined, color: '#c47ad4', title: 'Liq' },
    ...extras,
  ].filter((line) => line.cents !== undefined);
}
