import { describe, expect, it } from 'vitest';
import { FLOOR_START, floorCandles } from '../content/floor';
import { reportStop } from './feedback';
import { lastSwingLow } from './levels';
import type { Candle } from './market';
import {
  advance,
  createBook,
  equityStats,
  flatten,
  placeLimit,
  placeMarket,
} from './session';
import { plannedLoss } from './sizing';
import { fee, fillPrice, liquidationPrice, maintenanceBreached, value } from './trading';
import { s3B } from '../content/drills';

function candle(time: number, open: number, high: number, low: number, close: number): Candle {
  return { time, open, high, low, close, volume: 10 };
}

const flat = candle(0, 5_000_000, 5_020_000, 4_980_000, 5_000_000);

describe('session fills', () => {
  it('opens a long and a short and charges spread plus fees', () => {
    const book = createBook(0);
    const long = placeMarket(
      book,
      { id: 'L', side: 'long', quantity: 1_000_000, leverage: 1, stopLoss: 4_800_000, takeProfit: 5_400_000 },
      flat.close,
    );
    expect(long.player.position?.side).toBe('long');
    expect(long.player.position?.entry).toBe(fillPrice(flat.close, 'buy'));
    expect(long.player.cash).toBeLessThan(book.player.cash);
    const entryFee = fee(value(1_000_000, long.player.position!.entry));
    expect(long.player.position?.entryFee).toBe(entryFee);

    const short = placeMarket(
      book,
      { id: 'S', side: 'short', quantity: 1_000_000, leverage: 1, stopLoss: 5_200_000, takeProfit: 4_600_000 },
      flat.close,
    );
    expect(short.player.position?.entry).toBe(fillPrice(flat.close, 'close'));
    const down = flatten(short, 4_700_000);
    expect(down.player.trades[0].pnl).toBeGreaterThan(0);
    expect(down.player.trades[0].side).toBe('short');
    const up = flatten(short, 5_300_000);
    expect(up.player.trades[0].pnl).toBeLessThan(0);
  });

  it('loses money on an unchanged round trip', () => {
    const opened = placeMarket(
      createBook(0),
      { id: 'rt', side: 'long', quantity: 2_000_000, leverage: 1 },
      5_000_000,
    );
    const closed = flatten(opened, 5_000_000);
    expect(closed.player.cash).toBeLessThan(1_000_000);
    expect(closed.player.trades[0].pnl).toBeLessThan(0);
  });

  it('fills a long limit only after price trades through it', () => {
    const resting = placeLimit(createBook(0), {
      id: 'lim',
      side: 'long',
      quantity: 1_000_000,
      leverage: 1,
      limit: 4_900_000,
      stopLoss: 4_700_000,
      takeProfit: 5_200_000,
    });
    const missed = advance(resting, [
      flat,
      candle(1, 5_000_000, 5_050_000, 4_950_000, 5_010_000),
    ]);
    expect(missed.player.position).toBeNull();
    expect(missed.pending?.limit).toBe(4_900_000);
    const filled = advance(resting, [
      flat,
      candle(1, 5_000_000, 5_010_000, 4_850_000, 4_880_000),
    ]);
    expect(filled.player.position?.entry).toBe(fillPrice(4_900_000, 'buy'));
    expect(filled.pending).toBeNull();
    expect(filled.note).toBe('Limit fill.');
  });

  it('fills a short limit when price trades up through it', () => {
    const resting = placeLimit(createBook(0), {
      id: 'slim',
      side: 'short',
      quantity: 1_000_000,
      leverage: 1,
      limit: 5_100_000,
      stopLoss: 5_300_000,
      takeProfit: 4_800_000,
    });
    const filled = advance(resting, [
      flat,
      candle(1, 5_000_000, 5_150_000, 4_990_000, 5_120_000),
    ]);
    expect(filled.player.position?.side).toBe('short');
    expect(filled.player.position?.entry).toBe(fillPrice(5_100_000, 'close'));
  });

  it('stops a long on the way down and targets a short on the way down', () => {
    const long = placeMarket(
      createBook(0),
      { id: 'ls', side: 'long', quantity: 1_000_000, leverage: 1, stopLoss: 4_900_000, takeProfit: 5_600_000 },
      5_000_000,
    );
    const stopped = advance(long, [flat, candle(1, 5_000_000, 5_010_000, 4_800_000, 4_850_000)]);
    expect(stopped.player.position).toBeNull();
    expect(stopped.player.trades[0].exitReason).toBe('stop_loss');
    expect(stopped.player.trades[0].exit).toBe(fillPrice(4_800_000, 'close'));

    const short = placeMarket(
      createBook(0),
      { id: 'st', side: 'short', quantity: 1_000_000, leverage: 1, stopLoss: 5_400_000, takeProfit: 4_700_000 },
      5_000_000,
    );
    const targeted = advance(short, [flat, candle(1, 5_000_000, 5_020_000, 4_650_000, 4_700_000)]);
    expect(targeted.player.trades[0].exitReason).toBe('take_profit');
    expect(targeted.player.trades[0].pnl).toBeGreaterThan(0);
    const risk = plannedLoss(1_000_000, short.player.position!.entry, 5_400_000, 'short');
    expect(risk).toBeGreaterThan(0);
  });

  it('liquidates an isolated 5× long at the maintenance price and not a tick above it', () => {
    const opened = placeMarket(
      createBook(0),
      { id: 'lev', side: 'long', quantity: 1_000_000, leverage: 5 },
      5_000_000,
    );
    const pos = opened.player.position!;
    const liq = liquidationPrice(pos);
    expect(liq).not.toBeNull();
    expect(liq!).toBeLessThan(pos.entry);
    expect(maintenanceBreached(pos, liq!)).toBe(true);
    expect(maintenanceBreached(pos, liq! + 1)).toBe(false);
    expect(liquidationPrice({ ...pos, side: 'long', leverage: 1 })).toBeNull();

    const survived = advance(opened, [
      flat,
      candle(1, 5_000_000, 5_000_000, liq! + 1, liq! + 1),
    ]);
    expect(survived.player.position).not.toBeNull();

    const liquidated = advance(opened, [
      flat,
      candle(1, 5_000_000, 5_000_000, liq!, liq!),
    ]);
    expect(liquidated.player.trades[0].exitReason).toBe('liquidation');
    expect(liquidated.player.cash).toBeGreaterThanOrEqual(0);
    const stats = equityStats(liquidated.equity, liquidated.player.cash);
    expect(stats.drawdown).toBeGreaterThan(0);
  });

  it('fills a tight floor bracket and accepts the S3 swing stop', () => {
    const candles = floorCandles();
    const mid = candles[FLOOR_START].close;
    let book = placeMarket(
      createBook(FLOOR_START),
      {
        id: 'e2e',
        side: 'long',
        quantity: 1_000_000,
        leverage: 1,
        stopLoss: Math.round(mid * 0.992),
        takeProfit: Math.round(mid * 1.008),
      },
      mid,
    );
    let steps = 0;
    while (book.player.position && steps < 80) {
      book = advance(book, candles);
      steps += 1;
    }
    expect(book.player.trades.length).toBe(1);
    expect(steps).toBeLessThan(70);
    const entry = fillPrice(s3B[s3B.length - 1].close, 'buy');
    const stop = Math.round(lastSwingLow(s3B) * 0.995);
    expect(
      reportStop({ side: 'long', entry, stop, candles: s3B, quantity: 2_000_000 }).ok,
    ).toBe(true);
  });

  it('rejects a long stop above the market and a second order while one is open', () => {
    const book = createBook(0);
    expect(() =>
      placeMarket(book, { id: 'bad', side: 'long', quantity: 1_000_000, leverage: 1, stopLoss: 5_100_000 }, 5_000_000),
    ).toThrow();
    const opened = placeMarket(book, { id: 'ok', side: 'long', quantity: 1_000_000, leverage: 1 }, 5_000_000);
    expect(() => placeMarket(opened, { id: 'x', side: 'short', quantity: 1_000_000, leverage: 1 }, 5_000_000)).toThrow();
  });
});
