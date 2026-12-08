import { useEffect, useMemo, useRef, useState } from 'react';
import { dutchError } from '../copy';
import { presentScenario, scenarioById, scenarioTask, SCENARIOS } from '../content/scenarios';
import { account, STARTING_CASH, updateProtection } from '../engine/trading';
import { plannedLoss } from '../engine/sizing';
import { manualClose, startReplay, step, type Plan, type Replay, type RiskPercent } from '../engine/replay';
import {
  addDrawing,
  clearDrawings,
  undoDrawing,
  writeJournal,
  type Book,
  type Drawing,
  type DrawingPoint,
} from '../engine/session';
import { coachText, scoreClosedTrade } from '../engine/scoring';
import { formatR, formatUsd } from '../format';
import { awardScenario, PASS_SCORE, scenarioUnlocked, type Progress } from '../progress';
import { CandleChart, type ChartTool } from './CandleChart';
import { DrawingBar } from './FloorView';
import { positionLines } from './lines';
import { AccountStrip, BookPanels } from './Panels';
import { OrderTicket, type TicketDraft } from './Ticket';

export function ScenarioView({
  id,
  progress,
  onProgress,
}: {
  id: string;
  progress: Progress;
  onProgress: (next: Progress) => void;
}) {
  const scenario = scenarioById(id);
  if (!scenario) {
    return (
      <section className="panel">
        <h1>Scenario niet gevonden</h1>
        <a href="#/">Overzicht</a>
      </section>
    );
  }
  if (!scenarioUnlocked(progress, id)) {
    return (
      <section className="panel">
        <h1>Nog op slot</h1>
        <p>Haal het vorige scenario met minstens {PASS_SCORE} punten.</p>
        <a href="#/">Overzicht</a>
      </section>
    );
  }
  return <ScenarioSession key={id} id={id} progress={progress} onProgress={onProgress} />;
}

function ScenarioSession({
  id,
  progress,
  onProgress,
}: {
  id: string;
  progress: Progress;
  onProgress: (next: Progress) => void;
}) {
  const scenario = scenarioById(id)!;
  const visible = useMemo(() => presentScenario(scenario), [scenario]);
  const lastClose = visible.candles[visible.warmup - 1].close;
  const [plan, setPlan] = useState<Plan | null>(null);
  const [replay, setReplay] = useState<Replay>(() => startReplay(visible.warmup));
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<1 | 2 | 4>(1);
  const [choice, setChoice] = useState<'stop' | 'target' | 'entry' | null>(null);
  const [saved, setSaved] = useState(false);
  const [draft, setDraft] = useState<TicketDraft | null>(null);
  const [pin, setPin] = useState<{ nonce: number; stop?: number; target?: number }>({ nonce: 0 });
  const [tool, setTool] = useState<ChartTool>('cursor');
  const [draftPoint, setDraftPoint] = useState<DrawingPoint | null>(null);
  const [drawings, setDrawings] = useState<Drawing[]>([]);
  const [equity, setEquity] = useState<number[]>([STARTING_CASH]);
  const [error, setError] = useState<string | null>(null);

  const stepOnce = () => {
    if (!plan) return;
    setReplay((current) => step(current, visible.candles, plan, visible.warmup));
  };
  const stepRef = useRef(stepOnce);
  stepRef.current = stepOnce;

  useEffect(() => {
    if (replay.status === 'closed' || replay.status === 'missed') setPlaying(false);
  }, [replay.status]);

  useEffect(() => {
    if (!playing) return;
    const ms = speed === 1 ? 700 : speed === 2 ? 340 : 160;
    const timer = window.setInterval(() => stepRef.current(), ms);
    return () => window.clearInterval(timer);
  }, [playing, speed]);

  const shown = visible.candles.slice(0, Math.max(visible.warmup, replay.bar + 1));
  const position = replay.player.position;
  const mark = shown[shown.length - 1]?.close ?? lastClose;
  const unrealized = position ? account(replay.player, mark).unrealized : 0;
  const openRisk = position?.stopLoss
    ? plannedLoss(position.quantity, position.entry, position.stopLoss, position.side)
    : 0;
  const trade = replay.player.trades[0];
  const review = replay.status === 'closed' || replay.status === 'missed';

  useEffect(() => {
    const next = account(replay.player, mark).equity;
    setEquity((current) => (current[current.length - 1] === next ? current : [...current, next]));
  }, [mark, replay.player, replay.bar]);

  const parts =
    trade && choice && plan
      ? scoreClosedTrade({
          plan,
          candles: visible.candles,
          warmup: visible.warmup,
          fillBar: replay.fillBar ?? trade.tick,
          entryFill: trade.entry,
          exitReason: trade.exitReason,
          pnl: trade.pnl,
          holdBars: (replay.exitBar ?? replay.fillBar ?? 0) - (replay.fillBar ?? 0),
          choice,
          seed: scenario.seed + 99,
        })
      : null;

  const book: Book = {
    bar: Math.max(visible.warmup - 1, replay.bar),
    player: replay.player,
    pending:
      plan && replay.status === 'live' && !position && plan.entryKind === 'limit' && plan.limit
        ? {
            id: 'limit',
            side: plan.side,
            quantity: plan.quantity,
            leverage: 1,
            limit: plan.limit,
            stopLoss: plan.stop,
            takeProfit: plan.target,
            plan: '',
          }
        : null,
    drawings,
    equity,
    note: replay.note,
  };

  const drawBook = { ...book, drawings };

  const onDrawPoint = (point: DrawingPoint) => {
    try {
      if (tool === 'horizontal') {
        setDrawings(addDrawing(drawBook, { id: `d-${Date.now()}`, kind: 'horizontal', a: point }).drawings);
      } else if (!draftPoint) setDraftPoint(point);
      else {
        setDrawings(addDrawing(drawBook, { id: `d-${Date.now()}`, kind: 'trend', a: draftPoint, b: point }).drawings);
        setDraftPoint(null);
      }
      setError(null);
    } catch (caught) {
      setError(dutchError(caught));
    }
  };

  const onLine = (id: string, cents: number) => {
    if (!plan) {
      setPin((current) => ({
        nonce: current.nonce + 1,
        stop: id === 'stop' ? cents : current.stop ?? draft?.stop,
        target: id === 'target' ? cents : current.target ?? draft?.target,
      }));
      return;
    }
    if (position) {
      try {
        const stop = id === 'stop' ? cents : position.stopLoss;
        const target = id === 'target' ? cents : position.takeProfit;
        setReplay({ ...replay, player: updateProtection(replay.player, mark, replay.bar, stop, target) });
        setError(null);
      } catch (caught) {
        setError(dutchError(caught));
      }
      return;
    }
    setPlan({
      ...plan,
      stop: id === 'stop' ? cents : plan.stop,
      target: id === 'target' ? cents : plan.target,
    });
  };

  const nextIndex = SCENARIOS.findIndex((item) => item.id === id) + 1;
  const next = SCENARIOS[nextIndex];
  const task = scenarioTask(scenario, lastClose, formatUsd);

  return (
    <section className="stage">
      <p className="kicker">Scenario · {scenario.side === 'short' ? 'SHORT' : 'LONG'}</p>
      <h1>{visible.title}</h1>
      <p className="lead">{visible.blurb}</p>
      <div className="desk">
        <div className="desk-main">
          <p className="task" data-testid="task">
            {task}
          </p>
          <AccountStrip book={book} price={mark} />
          <DrawingBar
            tool={tool}
            count={drawings.length}
            onTool={(nextTool) => {
              setTool(nextTool);
              setDraftPoint(null);
            }}
            onUndo={() => setDrawings(undoDrawing(drawBook).drawings)}
            onClear={() => setDrawings(clearDrawings(drawBook).drawings)}
          />
          <CandleChart
            candles={shown}
            lines={
              position
                ? positionLines(position)
                : [
                    {
                      id: 'stop',
                      cents: plan?.stop ?? draft?.stop,
                      color: '#d4775b',
                      title: 'Stop',
                      draggable: true,
                    },
                    {
                      id: 'target',
                      cents: plan?.target ?? draft?.target,
                      color: '#8fbf7f',
                      title: 'Target',
                      draggable: true,
                    },
                  ]
            }
            drawings={drawings}
            draft={draftPoint}
            tool={tool}
            onLineChange={onLine}
            onDrawPoint={onDrawPoint}
          />
          <p className="meta">
            Bar {shown.length}/{visible.candles.length}
            {position ? ` · open ${formatR(openRisk > 0 ? unrealized / openRisk : 0)} · unrealized ${formatUsd(unrealized)}` : ''}
          </p>
          {plan && !review && (
            <div className="transport">
              <button type="button" onClick={() => setPlaying((value) => !value)}>
                {playing ? 'Pauze' : 'Play'}
              </button>
              <button type="button" onClick={stepOnce}>
                Stap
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
                disabled={!position}
                onClick={() => setReplay((current) => manualClose(current, visible.candles))}
              >
                Sluit handmatig
              </button>
            </div>
          )}
          {replay.note && <p className="meta">{replay.note}</p>}
          {error && <p className="hint">{error}</p>}
          <BookPanels
            book={book}
            price={mark}
            onJournal={(text) => setReplay((current) => ({ ...current, player: writeJournal(book, text).player }))}
            onClose={
              position && !review
                ? () => setReplay((current) => manualClose(current, visible.candles))
                : undefined
            }
          />
        </div>
        <aside className="desk-side">
          {!plan && (
            <OrderTicket
              cash={STARTING_CASH}
              mid={lastClose}
              allowShort={scenario.side === 'short'}
              allowLeverage={false}
              lockedSide={scenario.side}
              requireStop
              requireTarget
              presetRisk={1}
              riskOnly
              pinned={pin}
              submitLabel="Plan vastleggen"
              onDraft={setDraft}
              onSubmit={(order) => {
                if (!order.stopLoss || !order.takeProfit) return;
                const next: Plan = {
                  side: order.side,
                  entryKind: order.kind,
                  limit: order.limit,
                  stop: order.stopLoss,
                  target: order.takeProfit,
                  riskPercent: order.riskPercent as RiskPercent,
                  quantity: order.quantity,
                };
                setPlan(next);
                setReplay({ ...startReplay(visible.warmup), status: 'live' });
              }}
            />
          )}
          {review && (
            <div className="review">
              <h2>Review</h2>
              {trade ? (
                <>
                  <p>
                    {trade.side === 'short' ? 'SHORT' : 'LONG'} · exit {trade.exitReason.replace('_', ' ')} · pnl{' '}
                    {formatUsd(trade.pnl)}
                    {parts ? ` · ${formatR(parts.rMultiple)}` : ''}
                  </p>
                  <fieldset className="choices">
                    <legend>Wat maakte deze trade ongeldig?</legend>
                    {(
                      [
                        ['stop', 'De stop'],
                        ['target', 'De target'],
                        ['entry', 'De entry'],
                      ] as const
                    ).map(([value, label]) => (
                      <label key={value}>
                        <input
                          type="radio"
                          name="invalidation"
                          checked={choice === value}
                          onChange={() => setChoice(value)}
                        />
                        {label}
                      </label>
                    ))}
                  </fieldset>
                  {parts && (
                    <>
                      <ul className="score">
                        <li>
                          Risk discipline <b>{parts.risk}/30</b>
                        </li>
                        <li>
                          Plan <b>{parts.plan}/25</b>
                        </li>
                        <li>
                          Execution <b>{parts.execution}/15</b>
                        </li>
                        <li>
                          Review <b>{parts.review}/15</b>
                        </li>
                        <li>
                          Outcome <b>{parts.outcome}/15</b>
                        </li>
                        <li>
                          Totaal <b data-testid="total">{parts.total}/100</b>
                        </li>
                      </ul>
                      <p>{coachText(parts)}</p>
                      <p className="hint">Geslaagd vanaf {PASS_SCORE}. Een hogere score vervangt je vorige.</p>
                      <button
                        type="button"
                        onClick={() => {
                          onProgress(
                            awardScenario(
                              progress,
                              id,
                              scenario.side,
                              {
                                risk: parts.risk,
                                plan: parts.plan,
                                execution: parts.execution,
                                review: parts.review,
                                outcome: parts.outcome,
                              },
                              {
                                score: parts.total,
                                r: parts.rMultiple,
                                passed: parts.total >= PASS_SCORE,
                              },
                            ),
                          );
                          setSaved(true);
                        }}
                        disabled={saved}
                      >
                        Afronden
                      </button>
                      {saved && (
                        <p className="ok">
                          {parts.total >= PASS_SCORE ? 'Scenario gehaald.' : 'Nog niet gehaald. Je kunt opnieuw.'}{' '}
                          {parts.total >= PASS_SCORE && next ? (
                            <a href={`#/scenario/${next.id}`}>Volgend scenario</a>
                          ) : (
                            <a href="#/">Overzicht</a>
                          )}
                        </p>
                      )}
                    </>
                  )}
                </>
              ) : (
                <>
                  <p>{replay.note || 'Geen fill.'}</p>
                  <a href="#/">Overzicht</a>
                </>
              )}
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
