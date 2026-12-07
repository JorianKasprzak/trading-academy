import { useCallback, useEffect, useState } from 'react';
import type { DrillId } from './content/drills';
import { careerSnapshot } from './engine/career';
import { clearProgress, loadProgress, saveProgress, type Progress } from './progress';
import { CareerView } from './ui/CareerView';
import { DrillView } from './ui/DrillView';
import { FloorView } from './ui/FloorView';
import { HomeView } from './ui/HomeView';
import { ScenarioView } from './ui/ScenarioView';

type Route =
  | { name: 'home' }
  | { name: 'floor' }
  | { name: 'career' }
  | { name: 'drill'; id: DrillId }
  | { name: 'scenario'; id: string };

function parseHash(hash: string): Route {
  const path = hash.replace(/^#/, '') || '/';
  if (path === '/floor') return { name: 'floor' };
  if (path === '/career') return { name: 'career' };
  const drill = /^\/drill\/(s[1-5])$/.exec(path);
  if (drill) return { name: 'drill', id: drill[1] as DrillId };
  const scenario = /^\/scenario\/([a-z0-9-]+)$/.exec(path);
  if (scenario) return { name: 'scenario', id: scenario[1] };
  return { name: 'home' };
}

export function App() {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));
  const [progress, setProgress] = useState<Progress>(() => loadProgress());

  useEffect(() => {
    const onHash = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const update = useCallback((next: Progress) => {
    saveProgress(next);
    setProgress(next);
  }, []);
  const career = careerSnapshot(progress.career);

  return (
    <>
      <p className="disclaimer">Alleen educatie. Gesimuleerd. Geen financieel advies.</p>
      <header className="top">
        <a className="brand" href="#/">
          Trading Academy
        </a>
        <nav className="nav">
          <a href="#/career" data-testid="career-chip">
            {career.rank.title} · L{career.level} · {career.xp} XP
          </a>
          <a href="#/floor">Trading Floor</a>
        </nav>
        <span className="pill">BTC · simulatie</span>
      </header>
      <main>
        {route.name === 'floor' && <FloorView progress={progress} onProgress={update} />}
        {route.name === 'career' && <CareerView progress={progress} />}
        {route.name === 'home' && (
          <HomeView
            progress={progress}
            onReset={() => {
              clearProgress();
              setProgress(loadProgress());
            }}
          />
        )}
        {route.name === 'drill' && (
          <DrillView id={route.id} progress={progress} onProgress={update} />
        )}
        {route.name === 'scenario' && (
          <ScenarioView id={route.id} progress={progress} onProgress={update} />
        )}
      </main>
    </>
  );
}
