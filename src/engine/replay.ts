import type { Candle } from './market';
import { applyPrice, buy, close, initialPlayer, type Player, type Side } from './trading';

export type RiskPercent = 0.5 | 1 | 2;

export type Plan = {
  side: Side;
  entryKind: 'market' | 'limit';
  limit?: number;
  stop: number;
  target: number;
  riskPercent: RiskPercent;
  quantity: number;
};

export type ReplayStatus = 'plan' | 'live' | 'closed' | 'missed';

export type Replay = {
  bar: number;
  status: ReplayStatus;
  player: Player;
  note: string;
  fillBar?: number;
  exitBar?: number;
};

export function waypoints(candle: Candle): number[] {
  if (candle.close >= candle.open) {
    return [candle.open, candle.high, candle.low, candle.close];
  }
  return [candle.open, candle.low, candle.high, candle.close];
}

export function startReplay(warmup: number): Replay {
  return {
    bar: warmup - 1,
    status: 'plan',
    player: initialPlayer('leerling', 'M1', 0),
    note: '',
  };
}

function walk(player: Player, prices: number[]): Player {
  let next = player;
  for (const price of prices) {
    if (!next.position) break;
    next = applyPrice(next, price);
  }
  return next;
}

function limitTouched(path: number[], limit: number, side: Side): boolean {
  return path.some((price) => (side === 'short' ? price >= limit : price <= limit));
}

export function step(replay: Replay, candles: Candle[], plan: Plan, warmup: number): Replay {
  if (replay.status === 'closed' || replay.status === 'missed') return replay;
  const nextBar = replay.bar + 1;
  if (nextBar >= candles.length) return endOfSeries(replay, candles);
  const candle = candles[nextBar];
  const path = waypoints(candle);
  let player = replay.player;
  let status: ReplayStatus = 'live';
  let note = '';
  let fillBar = replay.fillBar;
  let exitBar = replay.exitBar;

  if (!player.position) {
    const first = replay.bar < warmup;
    if (plan.entryKind === 'market' && first) {
      try {
        player = buy(
          player,
          plan.quantity,
          candle.open,
          replay.bar + 1,
          'trade',
          plan.side,
          1,
          '',
          plan.stop,
          plan.target,
        );
        player = walk(player, path.slice(1));
        if (player.position || player.trades.length > replay.player.trades.length) fillBar = nextBar;
      } catch (error) {
        return {
          bar: nextBar,
          status: 'missed',
          player,
          note:
            error instanceof Error
              ? error.message
              : 'De markt opende voorbij je stop.',
        };
      }
    } else if (
      plan.entryKind === 'limit' &&
      plan.limit !== undefined &&
      limitTouched(path, plan.limit, plan.side)
    ) {
      const hitAt = path.findIndex((price) =>
        plan.side === 'short' ? price >= plan.limit! : price <= plan.limit!,
      );
      try {
        player = buy(
          player,
          plan.quantity,
          plan.limit,
          replay.bar + 1,
          'trade',
          plan.side,
          1,
          '',
          plan.stop,
          plan.target,
        );
        player = walk(player, path.slice(hitAt + 1));
        if (player.position || player.trades.length > replay.player.trades.length) fillBar = nextBar;
      } catch (error) {
        return {
          bar: nextBar,
          status: 'missed',
          player,
          note: error instanceof Error ? error.message : 'Geen fill.',
        };
      }
    }
  } else {
    player = walk(player, path);
  }

  if (!replay.player.position && player.position) note = 'Fill.';
  if (player.trades.length > replay.player.trades.length) {
    status = 'closed';
    exitBar = nextBar;
  }
  if (nextBar === candles.length - 1 && player.position) {
    player = close(player, candle.close, nextBar + 1, false, 'manual');
    status = 'closed';
    note = 'Einde van de reeks. Positie gesloten op de laatste close.';
    exitBar = nextBar;
  }
  if (nextBar === candles.length - 1 && !player.position && player.trades.length === replay.player.trades.length) {
    status = 'missed';
    note = 'Je limit is niet geraakt.';
  }
  return { bar: nextBar, status, player, note, fillBar, exitBar };
}

function endOfSeries(replay: Replay, candles: Candle[]): Replay {
  if (replay.player.position) {
    const last = candles[candles.length - 1];
    return {
      ...replay,
      status: 'closed',
      player: close(replay.player, last.close, replay.bar + 1, false, 'manual'),
      note: 'Einde van de reeks.',
    };
  }
  return { ...replay, status: 'missed', note: 'Geen fill.' };
}

export function manualClose(replay: Replay, candles: Candle[]): Replay {
  if (!replay.player.position) return replay;
  const price = candles[Math.min(replay.bar, candles.length - 1)].close;
  return {
    ...replay,
    status: 'closed',
    exitBar: replay.bar,
    player: close(replay.player, price, replay.bar + 1, false, 'manual'),
    note: 'Handmatig gesloten.',
  };
}
