import { useEffect, useMemo, useState } from 'react';
import { dutchError } from '../copy';
import { clearFloor, floorCandles, loadFloor, saveFloor } from '../content/floor';
import {
  addDrawing,
  advance,
  cancelPending,
  clearDrawings,
  createBook,
  flatten,
  placeLimit,
  placeMarket,
  protect,
  undoDrawing,
  writeJournal,
  type Book,
  type DrawingPoint,
} from '../engine/session';
import { dollarsToCents } from '../format';
import { CandleChart, type ChartTool } from './CandleChart';
import { positionLines } from './lines';
import { AccountStrip, BookPanels } from './Panels';
import { OrderTicket, ProtectionEditor, type TicketDraft } from './Ticket';
import { FLOOR_START } from '../content/floor';

export function FloorView() {
  const candles = useMemo(() => floorCandles(), []);
  const [book, setBook] = useState<Book>(() => loadFloor());
  const [tool, setTool] = useState<ChartTool>('cursor');
  const [draftPoint, setDraftPoint] = useState<DrawingPoint | null>(null);
  const [draft, setDraft] = useState<TicketDraft | null>(null);
  const [pin, setPin] = useState<{ nonce: number; stop?: number; target?: number }>({ nonce: 0 });
  const [stopText, setStopText] = useState('');
  const [targetText, setTargetText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<1 | 2 | 4>(1);

  useEffect(() => {
    saveFloor(book);
  }, [book]);

  const bar = Math.min(book.bar, candles.length - 1);
  const shown = candles.slice(0, bar + 1);
  const mid = shown[shown.length - 1]?.close ?? candles[0].close;
  const position = book.player.position;

  useEffect(() => {
    if (!playing) return;
    const ms = speed === 1 ? 700 : speed === 2 ? 340 : 160;
    const timer = window.setInterval(() => {
      setBook((current) => advance(current, candles));
    }, ms);
    return () => window.clearInterval(timer);
  }, [playing, speed, candles]);

  useEffect(() => {
    if (book.bar >= candles.length - 1) setPlaying(false);
  }, [book.bar, candles.length]);

  const applyProtection = (stop: number | undefined, target: number | undefined) => {
    if (!book.player.position) return;
    try {
      setBook(protect(book, mid, stop, target));
      setError(null);
    } catch (caught) {
      setError(dutchError(caught));
    }
  };

  const onLine = (id: string, cents: number) => {
    if (!position) {
      setPin((current) => ({
        nonce: current.nonce + 1,
        stop: id === 'stop' ? cents : current.stop,
        target: id === 'target' ? cents : current.target,
      }));
      return;
    }
    const stop = id === 'stop' ? cents : position.stopLoss;
    const target = id === 'target' ? cents : position.takeProfit;
    if (id === 'stop') setStopText((cents / 100).toFixed(2));
    if (id === 'target') setTargetText((cents / 100).toFixed(2));
    setError(null);
    applyProtection(stop, target);
  };

  const onDrawPoint = (point: DrawingPoint) => {
    try {
      if (tool === 'horizontal') {
        setBook(addDrawing(book, { id: `d-${Date.now()}`, kind: 'horizontal', a: point }));
      } else if (tool === 'trend') {
        if (!draftPoint) {
          setDraftPoint(point);
          return;
        }
        const start = draftPoint;
        setDraftPoint(null);
        setBook(addDrawing(book, { id: `d-${Date.now()}`, kind: 'trend', a: start, b: point }));
      }
      setError(null);
    } catch (caught) {
      setError(dutchError(caught));
    }
  };

  const lines = position
    ? positionLines(position)
    : [
        { id: 'stop', cents: draft?.stop, color: '#d4775b', title: 'Stop', draggable: true },
        { id: 'target', cents: draft?.target, color: '#8fbf7f', title: 'Target', draggable: true },
        { id: 'limit', cents: draft?.kind === 'limit' ? draft.limit : undefined, color: '#d9d0bc', title: 'Limit' },
      ];

  return (
    <section className="stage" data-testid="floor">
      <p className="kicker">Vrij spelen</p>
      <h1>Trading Floor</h1>
      <p className="task" data-testid="task">
        Vrije sessie op gesimuleerde BTC. Long of short, market of limit, stop en target op je eigen positie.
      </p>
      <div className="desk">
        <div className="desk-main">
          <AccountStrip book={book} price={mid} />
          <DrawingBar
            tool={tool}
            count={book.drawings.length}
            onTool={(next) => {
              setTool(next);
              setDraftPoint(null);
            }}
            onUndo={() => setBook((current) => undoDrawing(current))}
            onClear={() => setBook((current) => clearDrawings(current))}
          />
          <CandleChart
            candles={shown}
            lines={lines}
            drawings={book.drawings}
            draft={draftPoint}
            tool={tool}
            onLineChange={onLine}
            onDrawPoint={onDrawPoint}
          />
          <div className="transport">
            <button type="button" onClick={() => setPlaying((value) => !value)}>
              {playing ? 'Pauze' : 'Play'}
            </button>
            <button type="button" onClick={() => setBook((current) => advance(current, candles))}>
              Volgende candle
            </button>
            <fieldset className="choices">
              <legend>Snelheid</legend>
              {([1, 2, 4] as const).map((value) => (
                <label key={value}>
                  <input type="radio" name="speed" checked={speed === value} onChange={() => setSpeed(value)} />
                  {value}×
                </label>
              ))}
            </fieldset>
            <button
              type="button"
              className="ghost"
              onClick={() => {
                clearFloor();
                setBook(createBook(FLOOR_START));
                setPlaying(false);
                setError(null);
              }}
            >
              Reset vloer
            </button>
          </div>
          {book.note && <p className="meta">{book.note}</p>}
          {error && <p className="hint">{error}</p>}
          <BookPanels
            book={book}
            price={mid}
            onClose={position ? () => setBook((current) => flatten(current, mid)) : undefined}
            onCancel={book.pending ? () => setBook((current) => cancelPending(current)) : undefined}
            onJournal={(text) => setBook((current) => writeJournal(current, text))}
          />
        </div>
        <aside className="desk-side">
          {position ? (
            <ProtectionEditor
              stopText={stopText || (position.stopLoss ? (position.stopLoss / 100).toFixed(2) : '')}
              targetText={targetText || (position.takeProfit ? (position.takeProfit / 100).toFixed(2) : '')}
              error={error}
              onStop={(text) => {
                setStopText(text);
                const cents = dollarsToCents(text);
                if (!cents) return;
                setError(null);
                applyProtection(cents, position.takeProfit);
              }}
              onTarget={(text) => {
                setTargetText(text);
                const cents = dollarsToCents(text);
                if (!cents) return;
                setError(null);
                applyProtection(position.stopLoss, cents);
              }}
            />
          ) : (
            <OrderTicket
              cash={book.player.cash}
              mid={mid}
              pinned={pin}
              submitLabel={draft?.side === 'short' ? 'Open short' : 'Open long'}
              onDraft={setDraft}
              onSubmit={(order) => {
                try {
                  const next =
                    order.kind === 'limit' && order.limit
                      ? placeLimit(book, { ...order, limit: order.limit })
                      : placeMarket(book, order, mid);
                  setBook(next);
                  setError(null);
                  if (order.stopLoss) setStopText((order.stopLoss / 100).toFixed(2));
                  if (order.takeProfit) setTargetText((order.takeProfit / 100).toFixed(2));
                } catch (caught) {
                  setError(dutchError(caught));
                }
              }}
            />
          )}
        </aside>
      </div>
    </section>
  );
}

export function DrawingBar({
  tool,
  count,
  onTool,
  onUndo,
  onClear,
}: {
  tool: ChartTool;
  count: number;
  onTool: (tool: ChartTool) => void;
  onUndo: () => void;
  onClear: () => void;
}) {
  return (
    <div className="tools" role="toolbar" aria-label="Tekengereedschap">
      <button type="button" className={tool === 'cursor' ? 'on' : ''} aria-pressed={tool === 'cursor'} onClick={() => onTool('cursor')}>
        Cursor
      </button>
      <button
        type="button"
        className={tool === 'horizontal' ? 'on' : ''}
        aria-pressed={tool === 'horizontal'}
        onClick={() => onTool('horizontal')}
      >
        Horizontale lijn
      </button>
      <button type="button" className={tool === 'trend' ? 'on' : ''} aria-pressed={tool === 'trend'} onClick={() => onTool('trend')}>
        Trendline
      </button>
      <button type="button" className="ghost" onClick={onUndo} disabled={count === 0}>
        Ongedaan
      </button>
      <button type="button" className="ghost" onClick={onClear} disabled={count === 0}>
        Wis
      </button>
      <span className="hint">{count}/40</span>
    </div>
  );
}
