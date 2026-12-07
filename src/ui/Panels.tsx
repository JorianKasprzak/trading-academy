import { useEffect, useState } from 'react';
import { EXIT_LABEL } from '../copy';
import { account } from '../engine/trading';
import { plannedLoss } from '../engine/sizing';
import type { Book } from '../engine/session';
import { equityStats } from '../engine/session';
import { formatBtc, formatR, formatUsd } from '../format';
import { EquitySpark } from './EquityChart';

export function AccountStrip({
  book,
  price,
}: {
  book: Book;
  price: number;
}) {
  const snapshot = account(book.player, price);
  const stats = equityStats(book.equity, snapshot.equity);
  return (
    <div className="strip" data-testid="account">
      <span>
        Laatste close{' '}
        <b data-testid="last-close" data-cents={price}>
          {formatUsd(price)}
        </b>
      </span>
      <span>
        Equity <b>{formatUsd(snapshot.equity)}</b>
      </span>
      <span>
        Cash <b>{formatUsd(book.player.cash)}</b>
      </span>
      <span>
        Unrealized <b>{formatUsd(snapshot.unrealized)}</b>
      </span>
      <span>
        Drawdown <b>{(stats.drawdown * 100).toFixed(1)}%</b>
      </span>
      <EquitySpark points={[...book.equity, snapshot.equity]} />
      <span className="hint">Fee 0,05% · spread 0,02%</span>
    </div>
  );
}

export function BookPanels({
  book,
  price,
  onClose,
  onCancel,
  onJournal,
}: {
  book: Book;
  price: number;
  onClose?: () => void;
  onCancel?: () => void;
  onJournal?: (text: string) => void;
}) {
  const [tab, setTab] = useState<'positions' | 'history' | 'journal'>('positions');
  const position = book.player.position;
  const snapshot = account(book.player, price);
  const risk =
    position?.stopLoss !== undefined
      ? plannedLoss(position.quantity, position.entry, position.stopLoss, position.side)
      : 0;
  const r = risk > 0 ? snapshot.unrealized / risk : null;
  const journalSeed = position?.plan ?? book.player.trades[0]?.note ?? book.player.trades[0]?.plan ?? '';
  const [note, setNote] = useState(journalSeed);
  useEffect(() => {
    setNote(journalSeed);
  }, [journalSeed]);

  return (
    <section className="panels">
      <div className="tabs" role="tablist">
        {(
          [
            ['positions', 'Positie'],
            ['history', 'Geschiedenis'],
            ['journal', 'Journal'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={tab === id ? 'tab on' : 'tab'}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === 'positions' && (
        <div className="panel-body">
          {position ? (
            <div className="position" data-testid="position">
              <p>
                <b data-testid="position-side">{position.side === 'short' ? 'SHORT' : 'LONG'}</b>
                {' · '}
                {position.leverage}× · {formatBtc(position.quantity)}
              </p>
              <p>
                Entry <b data-testid="position-entry">{formatUsd(position.entry)}</b>
                {position.stopLoss ? ` · stop ${formatUsd(position.stopLoss)}` : ' · geen stop'}
                {position.takeProfit ? ` · target ${formatUsd(position.takeProfit)}` : ''}
              </p>
              <p>
                Unrealized {formatUsd(snapshot.unrealized)}
                {r === null ? '' : ` · ${formatR(r)}`}
                {' · '}entry fee {formatUsd(position.entryFee)}
              </p>
              {onClose && (
                <button type="button" onClick={onClose}>
                  Sluit positie
                </button>
              )}
            </div>
          ) : book.pending ? (
            <div className="position" data-testid="working-order">
              <p>
                Limit {book.pending.side === 'short' ? 'SHORT' : 'LONG'} @ {formatUsd(book.pending.limit)} ·{' '}
                {formatBtc(book.pending.quantity)}
              </p>
              {onCancel && (
                <button type="button" className="ghost" onClick={onCancel}>
                  Annuleer limit
                </button>
              )}
            </div>
          ) : (
            <p className="hint">Nog geen positie. Gebruik het ticket.</p>
          )}
        </div>
      )}
      {tab === 'history' && (
        <div className="panel-body">
          {book.player.trades.length === 0 && <p className="hint">Gesloten trades verschijnen hier, fees inbegrepen.</p>}
          <ul className="history">
            {book.player.trades.map((trade) => (
              <li key={trade.id} data-testid="trade-row">
                <b>{trade.side === 'short' ? 'SHORT' : 'LONG'}</b> {trade.leverage}× · {formatBtc(trade.quantity)}
                <span>
                  {formatUsd(trade.entry)} → {formatUsd(trade.exit)} · {EXIT_LABEL[trade.exitReason]} · {formatUsd(trade.pnl)}
                </span>
                <span className="hint">
                  Fees {formatUsd(trade.entryFee + trade.exitFee)}
                  {trade.plan ? ` · ${trade.plan}` : ''}
                  {trade.note ? ` · ${trade.note}` : ''}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {tab === 'journal' && (
        <div className="panel-body">
          <label className="field">
            Notitie
            <textarea
              aria-label="Journal"
              maxLength={280}
              rows={3}
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </label>
          {onJournal && (
            <button type="button" className="ghost" onClick={() => onJournal(note)}>
              Bewaar notitie
            </button>
          )}
          <p className="hint">De journal telt niet mee voor de score. Maximaal 280 tekens.</p>
        </div>
      )}
    </section>
  );
}
