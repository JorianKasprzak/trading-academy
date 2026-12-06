import { useMemo, useState } from 'react';
import {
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
  s5HighRisk,
  s5LowRisk,
  type DrillId,
} from '../content/drills';
import { STARTING_CASH } from '../engine/trading';
import { riskQuantity } from '../engine/sizing';
import { formatBtc, formatUsd } from '../format';
import { drillUnlocked, markDrill, type Progress } from '../progress';
import { CandleChart } from './CandleChart';
import { EquityChart } from './EquityChart';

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
      <p className="task">{copy.task}</p>
      <DrillBody
        id={id}
        done={done}
        onDone={() => onProgress(markDrill(progress, id))}
      />
      {done && (
        <p className="ok">
          Drill klaar.{' '}
          {upcoming ? <a href={`#/drill/${upcoming}`}>Naar {upcoming.toUpperCase()}</a> : <a href="#/">Overzicht</a>}
        </p>
      )}
    </section>
  );
}

function DrillBody({
  id,
  done,
  onDone,
}: {
  id: DrillId;
  done: boolean;
  onDone: () => void;
}) {
  if (id === 's1') return <StopDrill last={s1Candles[s1Candles.length - 1].close} candles={s1Candles} done={done} onDone={onDone} ready={s1Ready} />;
  if (id === 's2') return <SizingDrill done={done} onDone={onDone} />;
  if (id === 's3') return <TrendDrill done={done} onDone={onDone} />;
  if (id === 's4') return <SupportDrill done={done} onDone={onDone} />;
  return <RuinDrill done={done} onDone={onDone} />;
}

function StopDrill({
  last,
  candles,
  done,
  onDone,
  ready,
  support,
}: {
  last: number;
  candles: { time: number; open: number; high: number; low: number; close: number }[];
  done: boolean;
  onDone: () => void;
  ready: (stop: number, last: number) => boolean;
  support?: number;
}) {
  const [stop, setStop] = useState<number | undefined>(undefined);
  const lines = useMemo(
    () => [
      { cents: stop, color: '#d4775b', title: 'Stop' },
      { cents: support, color: '#d9d0bc', title: 'Support' },
    ],
    [stop, support],
  );
  const ok = stop !== undefined && ready(stop, support ? support : last);
  return (
    <>
      <p className="meta">
        Laatste close{' '}
        <strong data-testid="last-close" data-cents={last}>
          {formatUsd(last)}
        </strong>
      </p>
      <CandleChart
        candles={candles}
        lines={lines}
        onPriceClick={(cents) => setStop(cents)}
      />
      <label className="field">
        Stop (USD)
        <input
          inputMode="decimal"
          value={stop === undefined ? '' : (stop / 100).toFixed(2)}
          onChange={(event) => {
            const parsed = Number(event.target.value.replace(',', '.'));
            setStop(Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed * 100) : undefined);
          }}
        />
      </label>
      <button type="button" disabled={!ok || done} onClick={onDone}>
        Bevestig stop
      </button>
    </>
  );
}

function SizingDrill({ done, onDone }: { done: boolean; onDone: () => void }) {
  const [risk, setRisk] = useState<0.5 | 1 | 2>(0.5);
  const [target, setTarget] = useState<number | undefined>(undefined);
  const quantity = riskQuantity(STARTING_CASH, s2Last, 'long', 1, s2Stop, risk);
  const ok = target !== undefined && s2Ready(risk, target);
  const lines = useMemo(
    () => [
      { cents: s2Stop, color: '#d4775b', title: 'Stop' },
      { cents: target, color: '#8fbf7f', title: 'Target' },
      { cents: s2Last, color: '#e2a122', title: 'Entry' },
    ],
    [target],
  );
  return (
    <>
      <p className="meta">
        Entry <strong data-testid="last-close" data-cents={s2Last}>{formatUsd(s2Last)}</strong>
        {' · '}stop {formatUsd(s2Stop)}
        {' · '}size {formatBtc(quantity)}
      </p>
      <CandleChart candles={s2Candles} lines={lines} onPriceClick={setTarget} />
      <fieldset className="choices">
        <legend>Risk</legend>
        {([0.5, 1, 2] as const).map((value) => (
          <label key={value}>
            <input
              type="radio"
              name="risk"
              checked={risk === value}
              onChange={() => setRisk(value)}
            />
            {value}%
          </label>
        ))}
      </fieldset>
      <label className="field">
        Target (USD)
        <input
          inputMode="decimal"
          value={target === undefined ? '' : (target / 100).toFixed(2)}
          onChange={(event) => {
            const parsed = Number(event.target.value.replace(',', '.'));
            setTarget(Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed * 100) : undefined);
          }}
        />
      </label>
      <button type="button" disabled={!ok || done} onClick={onDone}>
        Bevestig size
      </button>
    </>
  );
}

function TrendDrill({ done, onDone }: { done: boolean; onDone: () => void }) {
  const [choice, setChoice] = useState<'A' | 'B' | null>(null);
  return (
    <>
      <div className="split">
        <div>
          <h2>Grafiek A</h2>
          <CandleChart candles={s3A} lines={[]} height={240} />
        </div>
        <div>
          <h2>Grafiek B</h2>
          <CandleChart candles={s3B} lines={[]} height={240} />
        </div>
      </div>
      <fieldset className="choices">
        <legend>Trend</legend>
        {(['A', 'B'] as const).map((label) => (
          <label key={label}>
            <input
              type="radio"
              name="trend"
              checked={choice === label}
              onChange={() => setChoice(label)}
            />
            Grafiek {label}
          </label>
        ))}
      </fieldset>
      <button type="button" disabled={choice !== s3Answer || done} onClick={onDone}>
        Bevestig
      </button>
    </>
  );
}

function SupportDrill({ done, onDone }: { done: boolean; onDone: () => void }) {
  return (
    <StopDrill
      last={s4Candles[s4Candles.length - 1].close}
      candles={s4Candles}
      done={done}
      onDone={onDone}
      ready={(stop) => s4Ready(stop)}
      support={s4Support}
    />
  );
}

function RuinDrill({ done, onDone }: { done: boolean; onDone: () => void }) {
  const [choice, setChoice] = useState<1 | 5 | null>(null);
  return (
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
  );
}
