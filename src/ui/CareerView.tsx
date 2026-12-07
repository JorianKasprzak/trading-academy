import { CAREER_LEVELS, levelContext } from '../content/careerLevels';
import { careerSnapshot, levelState } from '../engine/career';
import type { Progress } from '../progress';

export function CareerView({ progress }: { progress: Progress }) {
  const career = careerSnapshot(progress.career);
  return (
    <section className="stage" data-testid="career">
      <p className="kicker">{career.rank.title}</p>
      <h1>Loopbaan</h1>
      <p data-testid="career-summary">
        Rang <strong>{career.rank.title}</strong> · level{' '}
        <b data-testid="career-level">{career.level}</b> / 44 · <b data-testid="career-xp">{career.xp}</b> XP
      </p>
      {career.level > 1 && (
        <p className="ok" data-testid="level-unlock">
          Level {career.level} staat open: {career.current.title}.
          {career.current.unlock ? ` Vrijgespeeld: ${career.current.unlock}.` : ''}
        </p>
      )}
      <div className="bar" aria-label="XP in dit level">
        <span style={{ width: `${career.percent}%` }} />
      </div>
      <p className="meta">
        {career.complete
          ? 'Course complete. Blijf oefenen. Dit is geen licentie voor echt geld.'
          : `${career.earned} / ${career.target} XP op dit level · ${career.trades} / ${career.tradesNeeded} oefentrades · nog ${career.remaining} XP`}
      </p>
      <p className="task" data-testid="level-task">
        {career.context}
      </p>
      <p className="hint">
        XP volgt het proces: risk 30, plan 25, execution 15, review 15, outcome 15. Outcome is het enige deel dat
        naar PnL kijkt. Geen XP bij een liquidation, onder $100 exposure, of als je in dezelfde candle sluit. Short
        opent op level 5, 2× op level 7, limit op level 10, 5× op level 12. De Trading Floor blijft bruikbaar.
      </p>
      <ol className="levels">
        {CAREER_LEVELS.map((row) => {
          const state = levelState(career.level, row.level);
          const label = state === 'done' ? 'Gehaald' : state === 'current' ? 'Nu' : 'Op slot';
          return (
            <li key={row.level} data-testid={`level-${row.level}`} data-state={state}>
              <span className="kicker">{String(row.level).padStart(2, '0')}</span>
              <strong>{row.title}</strong>
              <em>{label}</em>
              <small>{levelContext(row)}</small>
              {row.unlock && <small className="unlock">Opent: {row.unlock}</small>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
