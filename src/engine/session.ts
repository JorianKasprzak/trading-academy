/**
 * Client book for the trading floor and for drills.
 * Limit orders rest until a later print trades through them, then fill through `buy`
 * (same spread and fee as a market order). Stops still fill at the crossed print.
 */
import type { Candle } from './market';
import { waypoints } from './replay';
import {
  account,
  applyPrice,
  buy,
  close,
  initialPlayer,
  liquidationPrice,
  STARTING_CASH,
  updateProtection,
  type Player,
  type Side,
} from './trading';

export type DrawingPoint = { time: number; price: number };

export type Drawing = {
  id: string;
  kind: 'horizontal' | 'trend';
  a: DrawingPoint;
  b?: DrawingPoint;
};

export type WorkingOrder = {
  id: string;
  side: Side;
  quantity: number;
  leverage: number;
  limit: number;
  stopLoss?: number;
  takeProfit?: number;
  plan: string;
  riskPercent?: number;
  sizedByRisk?: boolean;
};

export type Book = {
  bar: number;
  player: Player;
  pending: WorkingOrder | null;
  drawings: Drawing[];
  equity: number[];
  note: string;
};

export type OrderInput = {
  id: string;
  side: Side;
  quantity: number;
  leverage: number;
  stopLoss?: number;
  takeProfit?: number;
  plan?: string;
  limit?: number;
  riskPercent?: number;
  sizedByRisk?: boolean;
};

const MAX_DRAWINGS = 40;

export function createBook(startBar: number): Book {
  return {
    bar: startBar,
    player: initialPlayer('leerling', 'floor', 0),
    pending: null,
    drawings: [],
    equity: [STARTING_CASH],
    note: '',
  };
}

export function equityStats(samples: number[], markEquity: number) {
  let peak = markEquity;
  for (const value of samples) peak = Math.max(peak, value);
  const drawdown = peak > 0 ? (peak - markEquity) / peak : 0;
  return { peak, drawdown, equity: markEquity };
}

function tagRisk(player: Player, order: OrderInput): Player {
  if (!player.position || (order.riskPercent == null && order.sizedByRisk == null)) return player;
  return {
    ...player,
    position: {
      ...player.position,
      ...(order.riskPercent != null ? { riskPercent: order.riskPercent } : {}),
      ...(order.sizedByRisk != null ? { sizedByRisk: order.sizedByRisk } : {}),
    },
  };
}

function withEquity(book: Book, player: Player, price: number, note: string): Book {
  const equity = account(player, price).equity;
  return {
    ...book,
    player,
    note,
    equity: [...book.equity, equity],
  };
}

export function placeMarket(book: Book, order: OrderInput, mid: number): Book {
  if (book.pending) throw new Error('Cancel the working order first.');
  const player = tagRisk(
    buy(
      book.player,
      order.quantity,
      mid,
      book.bar,
      order.id,
      order.side,
      order.leverage,
      order.plan ?? '',
      order.stopLoss,
      order.takeProfit,
    ),
    order,
  );
  return { ...withEquity(book, player, mid, 'Market fill.'), pending: null };
}

export function placeLimit(book: Book, order: OrderInput & { limit: number }): Book {
  if (book.pending) throw new Error('Cancel the working order first.');
  if (!Number.isSafeInteger(order.limit) || order.limit <= 0) {
    throw new Error('Enter a valid limit.');
  }
  buy(
    book.player,
    order.quantity,
    order.limit,
    book.bar,
    order.id,
    order.side,
    order.leverage,
    order.plan ?? '',
    order.stopLoss,
    order.takeProfit,
  );
  return {
    ...book,
    pending: {
      id: order.id,
      side: order.side,
      quantity: order.quantity,
      leverage: order.leverage,
      limit: order.limit,
      stopLoss: order.stopLoss,
      takeProfit: order.takeProfit,
      plan: (order.plan ?? '').trim(),
      riskPercent: order.riskPercent,
      sizedByRisk: order.sizedByRisk,
    },
    note: 'Limit staat klaar.',
  };
}

export function orderPreview(cash: number, order: OrderInput, mid: number) {
  const player = buy(
    { ...initialPlayer('preview', 'M1', 0), cash },
    order.quantity,
    mid,
    0,
    'preview',
    order.side,
    order.leverage,
    '',
    order.stopLoss,
    order.takeProfit,
  );
  const position = player.position!;
  return {
    entry: position.entry,
    fee: position.entryFee,
    margin: position.margin,
    liquidation: liquidationPrice(position),
  };
}

export function cancelPending(book: Book): Book {
  return { ...book, pending: null, note: 'Limit geannuleerd.' };
}

export function protect(
  book: Book,
  mid: number,
  stopLoss?: number,
  takeProfit?: number,
): Book {
  return {
    ...book,
    player: updateProtection(book.player, mid, book.bar, stopLoss, takeProfit),
  };
}

export function flatten(book: Book, mid: number): Book {
  if (!book.player.position) return book;
  const player = close(book.player, mid, book.bar, false, 'manual');
  return { ...withEquity(book, player, mid, 'Handmatig gesloten.'), pending: null };
}

export function writeJournal(book: Book, text: string): Book {
  const trimmed = text.slice(0, 280);
  if (book.player.position) {
    return {
      ...book,
      player: {
        ...book.player,
        position: { ...book.player.position, plan: trimmed },
      },
    };
  }
  const [first, ...rest] = book.player.trades;
  if (!first) return book;
  return {
    ...book,
    player: { ...book.player, trades: [{ ...first, note: trimmed }, ...rest] },
  };
}

export function addDrawing(book: Book, drawing: Drawing): Book {
  if (book.drawings.length >= MAX_DRAWINGS) {
    throw new Error('Maximaal 40 tekeningen.');
  }
  return { ...book, drawings: [...book.drawings, drawing] };
}

export function undoDrawing(book: Book): Book {
  return { ...book, drawings: book.drawings.slice(0, -1) };
}

export function clearDrawings(book: Book): Book {
  return { ...book, drawings: [] };
}

function limitTouched(side: Side, limit: number, price: number): boolean {
  return side === 'short' ? price >= limit : price <= limit;
}

export function advance(book: Book, candles: Candle[]): Book {
  const next = book.bar + 1;
  if (next >= candles.length) return { ...book, note: 'Einde van de reeks.' };
  const path = waypoints(candles[next]);
  let player = book.player;
  let pending = book.pending;
  let note = '';
  const tradesBefore = player.trades.length;
  for (const price of path) {
    if (!player.position && pending && limitTouched(pending.side, pending.limit, price)) {
      try {
        player = tagRisk(
          buy(
            player,
            pending.quantity,
            pending.limit,
            next,
            pending.id,
            pending.side,
            pending.leverage,
            pending.plan,
            pending.stopLoss,
            pending.takeProfit,
          ),
          pending,
        );
        pending = null;
        note = 'Limit fill.';
      } catch (error) {
        pending = null;
        note = error instanceof Error ? error.message : 'Geen fill.';
      }
    }
    if (player.position) {
      const before = player.trades.length;
      player = applyPrice(player, price);
      if (player.trades.length > before) {
        const reason = player.trades[0].exitReason;
        player = {
          ...player,
          trades: [{ ...player.trades[0], exitTick: next }, ...player.trades.slice(1)],
        };
        note =
          reason === 'stop_loss'
            ? 'Stop fill.'
            : reason === 'take_profit'
              ? 'Target fill.'
              : reason === 'liquidation'
                ? 'Liquidation.'
                : note;
      }
    }
  }
  if (player.trades.length > tradesBefore && player.trades[0].exitTick !== next) {
    player = {
      ...player,
      trades: [{ ...player.trades[0], exitTick: next }, ...player.trades.slice(1)],
    };
  }
  const mark = candles[next].close;
  return {
    ...withEquity({ ...book, bar: next, pending }, player, mark, note),
    bar: next,
    pending,
  };
}

export function parseBook(raw: string | null, startBar: number): Book {
  if (!raw) return createBook(startBar);
  try {
    const parsed = JSON.parse(raw) as Partial<Book>;
    if (!parsed || typeof parsed.bar !== 'number' || !parsed.player || typeof parsed.player.cash !== 'number') {
      return createBook(startBar);
    }
    return {
      bar: parsed.bar,
      player: {
        username: parsed.player.username || 'leerling',
        experience: parsed.player.experience || 'floor',
        started: parsed.player.started || 0,
        cash: parsed.player.cash,
        position: parsed.player.position ?? null,
        trades: Array.isArray(parsed.player.trades) ? parsed.player.trades : [],
      },
      pending: parsed.pending ?? null,
      drawings: Array.isArray(parsed.drawings) ? parsed.drawings : [],
      equity: Array.isArray(parsed.equity) && parsed.equity.length ? parsed.equity : [STARTING_CASH],
      note: typeof parsed.note === 'string' ? parsed.note : '',
    };
  } catch {
    return createBook(startBar);
  }
}
