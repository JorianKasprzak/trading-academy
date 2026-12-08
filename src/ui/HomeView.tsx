import { DRILL_COPY, DRILL_ORDER } from '../content/drills';
import { SCENARIOS } from '../content/scenarios';
import { careerSnapshot } from '../engine/career';
import { drillUnlocked, scenarioUnlocked, type Progress } from '../progress';

export function HomeView({
  progress,
  onReset,
}: {
  progress: Progress;
  onReset: () => void;
}) {
  const drillsDone = DRILL_ORDER.filter((id) => progress.drills[id]).length;
  const scenariosDone = SCENARIOS.filter((scenario) => progress.scenarios[scenario.id]?.passed).length;
  const career = careerSnapshot(progress.career);
  return (
    <div className="home">
      <section className="hero">
        <p className="kicker">Bitcoin · simulatie</p>
        <h1>Leer traden door het te doen.</h1>
        <p className="lead">
          De Trading Floor is de simulator: long en short, stops op de grafiek, je eigen positie. Drills en
          scenario&apos;s gebeuren daarin. Eerst een plan, dan de candles, dan een review.
        </p>
        <p>
          <a className="floor-link" href="#/floor">
            Open de Trading Floor
          </a>
        </p>
        <p className="meta">
          {career.rank.title} · level {career.level}/44 · {career.xp} XP · {drillsDone}/5 drills · {scenariosDone}/12
          scenario&apos;s gehaald
        </p>
        <p>
          <a href="#/career">Loopbaan</a>
        </p>
      </section>
      <section>
        <h2>Drills</h2>
        <div className="cards">
          {DRILL_ORDER.map((id) => {
            const open = drillUnlocked(progress, id);
            const done = progress.drills[id] === true;
            const body = (
              <>
                <span className="kicker">{id.toUpperCase()}</span>
                <strong>{DRILL_COPY[id].title}</strong>
                <em>{done ? 'Klaar' : open ? 'Open' : 'Op slot'}</em>
              </>
            );
            return open ? (
              <a key={id} className="card" href={`#/drill/${id}`}>
                {body}
              </a>
            ) : (
              <span key={id} className="card locked">
                {body}
              </span>
            );
          })}
        </div>
      </section>
      <section>
        <h2>Scenario&apos;s</h2>
        <div className="cards">
          {SCENARIOS.map((scenario, index) => {
            const open = scenarioUnlocked(progress, scenario.id);
            const result = progress.scenarios[scenario.id];
            const body = (
              <>
                <span className="kicker">{String(index + 1).padStart(2, '0')}</span>
                <strong>{scenario.title}</strong>
                <em>
                  {result ? `${result.score} pt` : open ? 'Open' : 'Op slot'}
                </em>
              </>
            );
            return open ? (
              <a key={scenario.id} className="card" href={`#/scenario/${scenario.id}`}>
                {body}
              </a>
            ) : (
              <span key={scenario.id} className="card locked">
                {body}
              </span>
            );
          })}
        </div>
      </section>
      <button type="button" className="ghost" onClick={onReset}>
        Wis voortgang
      </button>
    </div>
  );
}
