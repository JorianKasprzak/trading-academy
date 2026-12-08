import { useState, type ReactNode } from 'react';
import { dutchError } from '../copy';
import {
  drillTask,
  DRILL_COPY,
  nextDrill,
  s1Candles,
  s1Ready,
  s2Candles,
  s2Last,
  s2Ready,
  s2Stop,
  s3A,
  s3Answer,
  s3B,
  s4Candles,
  s4Ready,
  s4Support,
  s5Candles,
  s5HighRisk,
  s5LowRisk,
  type DrillId,
} from '../content/drills';
import { reportStop } from '../engine/feedback';
import { lastSwingLow } from '../engine/levels';
import type { Candle } from '../engine/market';
import {
  addDrawing,
  clearDrawings,
  createBook,
  placeMarket,
  protect,
  undoDrawing,
  writeJournal,
  type Book,
  type DrawingPoint,
} from '../engine/session';
import { riskQuantity } from '../engine/sizing';
import { STARTING_CASH, type Position } from '../engine/trading';
import { dollarsToCents, formatUsd } from '../format';
import { careerSnapshot } from '../engine/career';
import { awardDrill, drillUnlocked, type Progress } from '../progress';
import { CandleChart, type ChartTool } from './CandleChart';
import { EquityChart } from './EquityChart';
import { positionLines } from './lines';
import { AccountStrip, BookPanels } from './Panels';
import { OrderTicket, ProtectionEditor } from './Ticket';
import { DrawingBar } from './FloorView';

export function DrillView({
  id,
  progress,
  onProgress,
}: {
  id: DrillId;
  progress: Progress;
  onProgress: (next: Progress) => void;
}) {
  const copy = DRILL_COPY[id];
  const done = progress.drills[id] === true;
  const upcoming = nextDrill(id);
  const career = careerSnapshot(progress.career);
  if (!drillUnlocked(progress, id)) {
    return (
      <section className="panel">
        <h1>Nog op slot</h1>
        <p>Rond de vorige drill af.</p>
        <a href="#/">Overzicht</a>
      </section>
    );
  }
  return (
    <section className="stage">
      <p className="kicker">{id.toUpperCase()}</p>
      <h1>{copy.title}</h1>
      <p className="lead">{copy.body}</p>
      <DrillBody id={id} done={done} onDone={() => onProgress(awardDrill(progress, id))} />
      {done && (
        <p className="ok" data-testid="drill-xp">
          Drill klaar. Loopbaan staat op level {career.level} met {career.xp} XP.{' '}
          {upcoming ? <a href={`#/drill/${upcoming}`}>Naar {upcoming.toUpperCase()}</a> : <a href="#/">Overzicht</a>}
        </p>
      )}
    </section>
  );
}

function openLong(candles: Candle[], quantity: number, stop?: number): Book {
  const bar = candles.length - 1;
  const mid = candles[bar].close;
  return placeMarket(
    createBook(bar),
    { id: 'drill', side: 'long', quantity, leverage: 1, stopLoss: stop },
    mid,
  );
}

function DrillBody({ id, done, onDone }: { id: DrillId; done: boolean; onDone: () => void }) {
  if (id === 's1') return <StopLesson candles={s1Candles} done={done} onDone={onDone} mode="swing" />;
  if (id === 's2') return <SizingLesson done={done} onDone={onDone} />;
  if (id === 's3') return <TrendLesson done={done} onDone={onDone} />;
  if (id === 's4') return <StopLesson candles={s4Candles} done={done} onDone={onDone} mode="support" />;
  return <RuinLesson done={done} onDone={onDone} />;
}

function Desk({
  book,
  setBook,
  candles,
  task,
  extras,
  aside,
  onPriceClick,
}: {
  book: Book;
  setBook: (book: Book) => void;
  candles: Candle[];
  task: string;
  extras?: { cents?: number; color: string; title: string }[];
  aside: ReactNode;
  onPriceClick?: (cents: number) => void;
}) {
  const [tool, setTool] = useState<ChartTool>('cursor');
  const [draftPoint, setDraftPoint] = useState<DrawingPoint | null>(null);
  const [drawError, setDrawError] = useState<string | null>(null);
  const bar = Math.min(book.bar, candles.length - 1);
  const shown = candles.slice(0, bar + 1);
  const mid = shown[shown.length - 1]?.close ?? 0;
  const onDrawPoint = (point: DrawingPoint) => {
    try {
      if (tool === 'horizontal') setBook(addDrawing(book, { id: `d-${Date.now()}`, kind: 'horizontal', a: point }));
      else if (!draftPoint) {
        setDraftPoint(point);
        return;
      } else {
        setBook(addDrawing(book, { id: `d-${Date.now()}`, kind: 'trend', a: draftPoint, b: point }));
        setDraftPoint(null);
      }
      setDrawError(null);
    } catch (error) {
      setDrawError(dutchError(error));
    }
  };
  return (
    <div className="desk">
      <div className="desk-main">
        <p className="task" data-testid="task">
          {task}
        </p>
        <AccountStrip book={book} price={mid} />
        <DrawingBar
          tool={tool}
          count={book.drawings.length}
          onTool={(next) => {
            setTool(next);
            setDraftPoint(null);
          }}
          onUndo={() => setBook(undoDrawing(book))}
          onClear={() => setBook(clearDrawings(book))}
        />
        <CandleChart
          candles={shown}
          lines={positionLines(book.player.position, extras)}
          drawings={book.drawings}
          draft={draftPoint}
          tool={tool}
          onLineChange={(id, cents) => {
            const position = book.player.position;
            if (!position) return;
            const stop = id === 'stop' ? cents : position.stopLoss;
            const target = id === 'target' ? cents : position.takeProfit;
            try {
              setBook(protect(book, mid, stop, target));
              setDrawError(null);
            } catch (error) {
              setDrawError(dutchError(error));
            }
          }}
          onDrawPoint={onDrawPoint}
          onPriceClick={onPriceClick}
        />
        {drawError && <p className="hint">{drawError}</p>}
        <BookPanels book={book} price={mid} onJournal={(text) => setBook(writeJournal(book, text))} />
      </div>
      <aside className="desk-side">{aside}</aside>
    </div>
  );
}

function StopLesson({
  candles,
  done,
  onDone,
  mode,
}: {
  candles: Candle[];
  done: boolean;
  onDone: () => void;
  mode: 'swing' | 'support';
}) {
  const taskId: DrillId = mode === 'swing' ? 's1' : 's4';
  const [book, setBook] = useState(() => openLong(candles, 2_000_000));
  const [stopText, setStopText] = useState('');
  const [targetText, setTargetText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const position = book.player.position as Position;
  const mid = candles[candles.length - 1].close;
  const typed = dollarsToCents(stopText);
  const stop = position.stopLoss ?? typed ?? undefined;
  const report = stop
    ? reportStop({ side: 'long', entry: position.entry, stop, candles, quantity: position.quantity })
    : null;
  const swing = lastSwingLow(candles);
  const ready =
    position.stopLoss !== undefined &&
    (mode === 'swing' ? s1Ready(position.stopLoss, position.entry, candles) : s4Ready(position.stopLoss));

  const apply = (nextStop: number | undefined, nextTarget: number | undefined) => {
    try {
      setBook(protect(book, mid, nextStop, nextTarget));
      setError(null);
    } catch (caught) {
      setError(dutchError(caught));
    }
  };

  return (
    <Desk
      book={book}
      setBook={setBook}
      candles={candles}
      task={drillTask(taskId)}
      extras={mode === 'support' ? [{ cents: s4Support, color: '#d9d0bc', title: 'Support' }] : []}
      onPriceClick={(cents) => {
        setStopText((cents / 100).toFixed(2));
        apply(cents, position.takeProfit);
      }}
      aside={
        <>
          <p className="meta">
            Swing low <strong data-testid="swing" data-cents={swing}>{formatUsd(swing)}</strong>
            {mode === 'support' ? ` · support ${formatUsd(s4Support)}` : ''}
          </p>
          <ProtectionEditor
            stopText={stopText}
            targetText={targetText}
            error={error}
            onStop={(text) => {
              setStopText(text);
              const cents = dollarsToCents(text);
              if (cents) apply(cents, position.takeProfit);
            }}
            onTarget={(text) => {
              setTargetText(text);
              const cents = dollarsToCents(text);
              if (cents) apply(position.stopLoss, cents);
            }}
          />
          {report && (
            <ul className="score" data-testid="stop-feedback">
              <li>
                Afstand <b>{(report.distancePct * 100).toFixed(1).replace('.', ',')}%</b>
              </li>
              <li>
                1R <b>{formatUsd(report.riskCents)}</b>
              </li>
              <li>
                Swing <b>{report.beyondSwing ? 'er voorbij' : 'nog niet voorbij'}</b>
              </li>
              <li>
                Candle range <b>{report.tooTight ? 'te krap' : 'ruim genoeg'}</b>
              </li>
            </ul>
          )}
          <button type="button" disabled={!ready || done} onClick={onDone}>
            Bevestig stop
          </button>
        </>
      }
    />
  );
}

function SizingLesson({ done, onDone }: { done: boolean; onDone: () => void }) {
  const [book, setBook] = useState(() => createBook(s2Candles.length - 1));
  const [openedRisk, setOpenedRisk] = useState<number | null>(null);
  const position = book.player.position;
  const expected = riskQuantity(STARTING_CASH, s2Last, 'long', 1, s2Stop, 1);
  const ready =
    position?.takeProfit !== undefined &&
    openedRisk === 1 &&
    position.quantity === expected &&
    s2Ready(1, position.takeProfit);
  return (
    <Desk
      book={book}
      setBook={setBook}
      candles={s2Candles}
      task={drillTask('s2')}
      aside={
        position ? (
          <>
            <p className="hint">
              {ready
                ? 'De positie staat op 1% risk met een target van minstens 2R.'
                : 'Open opnieuw via reset van de pagina als de size niet op 1% risk staat, of pas de target aan.'}
            </p>
            <button type="button" disabled={!ready || done} onClick={onDone}>
              Bevestig size
            </button>
          </>
        ) : (
          <OrderTicket
            cash={book.player.cash}
            mid={s2Last}
            allowShort={false}
            allowLeverage={false}
            lockedSide="long"
            requireStop
            requireTarget
            presetStop={s2Stop}
            lockStop
            presetRisk={1}
            riskOnly
            submitLabel="Open long"
            onSubmit={(order) => {
              try {
                setBook(placeMarket(book, { ...order, stopLoss: s2Stop }, s2Last));
                setOpenedRisk(order.riskPercent);
              } catch (error) {
                setOpenedRisk(null);
              }
            }}
          />
        )
      }
    />
  );
}

function TrendLesson({ done, onDone }: { done: boolean; onDone: () => void }) {
  const [book, setBook] = useState(() => openLong(s3B, 2_000_000));
  const [choice, setChoice] = useState<'A' | 'B' | null>(null);
  const [stopText, setStopText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const position = book.player.position!;
  const mid = s3B[s3B.length - 1].close;
  const ready =
    choice === s3Answer &&
    position.stopLoss !== undefined &&
    reportStop({
      side: 'long',
      entry: position.entry,
      stop: position.stopLoss,
      candles: s3B,
      quantity: position.quantity,
    }).ok;
  return (
    <>
      <div className="split">
        <div>
          <h2>Grafiek A</h2>
          <CandleChart candles={s3A} lines={[]} height={220} />
        </div>
        <div>
          <h2>Grafiek B · jouw long</h2>
        </div>
      </div>
      <Desk
        book={book}
        setBook={setBook}
        candles={s3B}
        task={drillTask('s3')}
        aside={
          <>
            <fieldset className="choices">
              <legend>Trend</legend>
              {(['A', 'B'] as const).map((label) => (
                <label key={label}>
                  <input type="radio" name="trend" checked={choice === label} onChange={() => setChoice(label)} />
                  Grafiek {label}
                </label>
              ))}
            </fieldset>
            <ProtectionEditor
              stopText={stopText}
              targetText=""
              error={error}
              onStop={(text) => {
                setStopText(text);
                const cents = dollarsToCents(text);
                if (!cents) return;
                try {
                  setBook(protect(book, mid, cents, position.takeProfit));
                  setError(null);
                } catch (caught) {
                  setError(dutchError(caught));
                }
              }}
              onTarget={() => undefined}
            />
            <button type="button" disabled={!ready || done} onClick={onDone}>
              Bevestig
            </button>
          </>
        }
      />
    </>
  );
}

function RuinLesson({ done, onDone }: { done: boolean; onDone: () => void }) {
  const [book, setBook] = useState(() => {
    const mid = s5Candles[s5Candles.length - 1].close;
    const stop = Math.round(mid * 0.98);
    const quantity = Math.max(10_000, riskQuantity(STARTING_CASH, mid, 'long', 1, stop, 1));
    return openLong(s5Candles, quantity, stop);
  });
  const [choice, setChoice] = useState<1 | 5 | null>(null);
  return (
    <Desk
      book={book}
      setBook={setBook}
      candles={s5Candles}
      task={drillTask('s5')}
      aside={
        <>
          <EquityChart low={s5LowRisk} high={s5HighRisk} />
          <fieldset className="choices">
            <legend>Risk</legend>
            <label>
              <input type="radio" name="ruin" checked={choice === 1} onChange={() => setChoice(1)} />
              1% risk
            </label>
            <label>
              <input type="radio" name="ruin" checked={choice === 5} onChange={() => setChoice(5)} />
              5% risk
            </label>
          </fieldset>
          <button type="button" disabled={choice !== 1 || done} onClick={onDone}>
            Bevestig
          </button>
        </>
      }
    />
  );
}
