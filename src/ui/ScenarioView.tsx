import { useEffect, useMemo, useRef, useState } from 'react';
import { presentScenario, scenarioById, SCENARIOS } from '../content/scenarios';
import { account, STARTING_CASH } from '../engine/trading';
import { plannedLoss, riskQuantity } from '../engine/sizing';
import { manualClose, startReplay, step, type Plan, type Replay, type RiskPercent } from '../engine/replay';
import { coachText, scoreClosedTrade } from '../engine/scoring';
import { dollarsToCents, formatBtc, formatR, formatUsd } from '../format';
import { markScenario, PASS_SCORE, scenarioUnlocked, type Progress } from '../progress';
import { CandleChart } from './CandleChart';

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
  const [entryKind, setEntryKind] = useState<'market' | 'limit'>('market');
  const [limitText, setLimitText] = useState('');
  const [stopText, setStopText] = useState('');
  const [targetText, setTargetText] = useState('');
  const [riskPercent, setRiskPercent] = useState<RiskPercent>(1);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [replay, setReplay] = useState<Replay>(() => startReplay(visible.warmup));
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<1 | 2 | 4>(1);
  const [choice, setChoice] = useState<'stop' | 'target' | 'entry' | null>(null);
  const [saved, setSaved] = useState(false);

  const limitCents = dollarsToCents(limitText);
  const stopCents = dollarsToCents(stopText);
  const targetCents = dollarsToCents(targetText);
  const reference = entryKind === 'limit' && limitCents ? limitCents : lastClose;
  const quantity =
    stopCents && stopCents < reference
      ? riskQuantity(STARTING_CASH, reference, 'long', 1, stopCents, riskPercent)
      : 0;

  const message = planIssue({
    entryKind,
    limitCents,
    stopCents,
    targetCents,
    reference,
    quantity,
  });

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
  const openRisk = position ? plannedLoss(position.quantity, position.entry, position.stopLoss ?? mark, 'long') : 0;
  const trade = replay.player.trades[0];
  const review = replay.status === 'closed' || replay.status === 'missed';
  const parts =
    trade && choice
      ? scoreClosedTrade({
          plan: plan!,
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

  const submit = () => {
    if (message || !stopCents || !targetCents) return;
    const next: Plan = {
      side: 'long',
      entryKind,
      limit: limitCents ?? undefined,
      stop: stopCents,
      target: targetCents,
      riskPercent,
      quantity,
    };
    setPlan(next);
    setReplay({ ...startReplay(visible.warmup), status: 'live' });
  };

  const finish = () => {
    if (!parts) return;
    onProgress(
      markScenario(progress, id, {
        score: parts.total,
        r: parts.rMultiple,
        passed: parts.total >= PASS_SCORE,
      }),
    );
    setSaved(true);
  };

  const nextIndex = SCENARIOS.findIndex((item) => item.id === id) + 1;
  const next = SCENARIOS[nextIndex];

  return (
    <section className="stage">
      <p className="kicker">Scenario</p>
      <h1>{visible.title}</h1>
      <p className="lead">{visible.blurb}</p>
      <p className="meta">
        Laatste close{' '}
        <strong data-testid="last-close" data-cents={mark}>
          {formatUsd(mark)}
        </strong>
        {' · '}bar {Math.max(visible.warmup, replay.bar + 1)}/{visible.candles.length}
        {' · '}equity {formatUsd(position ? account(replay.player, mark).equity : replay.player.cash)}
      </p>
      <CandleChart
        candles={shown}
        lines={[
          { cents: plan?.stop ?? stopCents ?? undefined, color: '#d4775b', title: 'Stop' },
          { cents: plan?.target ?? targetCents ?? undefined, color: '#8fbf7f', title: 'Target' },
          { cents: position?.entry, color: '#e2a122', title: 'Entry' },
        ]}
      />
      {!plan && (
        <form
          className="ticket"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <fieldset className="choices">
            <legend>Richting</legend>
            <label>
              <input type="radio" name="side" checked onChange={() => undefined} /> Long
            </label>
            <label>
              <input type="radio" name="side" disabled /> Short
            </label>
          </fieldset>
          <p className="hint">Short komt later, bij perpetuals. Nu alleen spot long.</p>
          <fieldset className="choices">
            <legend>Entry</legend>
            <label>
              <input
                type="radio"
                name="entry"
                checked={entryKind === 'market'}
                onChange={() => setEntryKind('market')}
              />
              Market
            </label>
            <label>
              <input
                type="radio"
                name="entry"
                checked={entryKind === 'limit'}
                onChange={() => setEntryKind('limit')}
              />
              Limit
            </label>
          </fieldset>
          {entryKind === 'limit' && (
            <label className="field">
              Limit
              <input value={limitText} onChange={(event) => setLimitText(event.target.value)} inputMode="decimal" />
            </label>
          )}
          <label className="field">
            Stop
            <input aria-label="Stop" value={stopText} onChange={(event) => setStopText(event.target.value)} inputMode="decimal" />
          </label>
          <label className="field">
            Target
            <input aria-label="Target" value={targetText} onChange={(event) => setTargetText(event.target.value)} inputMode="decimal" />
          </label>
          <fieldset className="choices">
            <legend>Risk</legend>
            {([0.5, 1, 2] as const).map((value) => (
              <label key={value}>
                <input
                  type="radio"
                  name="risk"
                  checked={riskPercent === value}
                  onChange={() => setRiskPercent(value)}
                />
                {value}%
              </label>
            ))}
          </fieldset>
          <p className="meta">
            Size <strong data-testid="size">{formatBtc(quantity)}</strong>
            {stopCents && quantity > 0
              ? ` · verlies bij stop ${formatUsd(plannedLoss(quantity, reference, stopCents, 'long'))}`
              : ''}
          </p>
          {message && <p className="hint">{message}</p>}
          <button type="submit" disabled={message !== null}>
            Plan vastleggen
          </button>
        </form>
      )}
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
          <button type="button" disabled={!position} onClick={() => setReplay((current) => manualClose(current, visible.candles))}>
            Sluit handmatig
          </button>
          {position && (
            <p className="meta">
              Open {formatR(openRisk > 0 ? unrealized / openRisk : 0)} · unrealized {formatUsd(unrealized)}
            </p>
          )}
        </div>
      )}
      {review && (
        <div className="review">
          <h2>Review</h2>
          {trade ? (
            <>
              <p>
                Exit {trade.exitReason.replace('_', ' ')} · pnl {formatUsd(trade.pnl)}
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
                    <li>Risk discipline <b>{parts.risk}/30</b></li>
                    <li>Plan <b>{parts.plan}/25</b></li>
                    <li>Execution <b>{parts.execution}/15</b></li>
                    <li>Review <b>{parts.review}/15</b></li>
                    <li>Outcome <b>{parts.outcome}/15</b></li>
                    <li>Totaal <b data-testid="total">{parts.total}/100</b></li>
                  </ul>
                  <p>{coachText(parts)}</p>
                  <p className="hint">Geslaagd vanaf {PASS_SCORE}. Een hogere score vervangt je vorige.</p>
                  <button type="button" onClick={finish} disabled={saved}>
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
    </section>
  );
}

function planIssue(input: {
  entryKind: 'market' | 'limit';
  limitCents: number | null;
  stopCents: number | null;
  targetCents: number | null;
  reference: number;
  quantity: number;
}): string | null {
  if (!input.stopCents || !input.targetCents) return 'Vul stop en target in.';
  if (input.entryKind === 'limit' && !input.limitCents) return 'Vul een limit in.';
  if (input.stopCents >= input.reference) return 'De stop moet onder de entry.';
  if (input.targetCents <= input.reference) return 'De target moet boven de entry.';
  if (input.quantity < 10_000) return 'De size is te klein. Kies een ruimere stop of meer risk.';
  return null;
}
