'use client';
import { flushSync } from 'react-dom';
import { gameRequest } from '../lib/local-game';
import { needsFirstTradeGuide } from './beginner-order';
import { tradeXpRate } from '../domain/career';
import { practicePrompt } from '../domain/practice';
import LessonCoach from './lesson-coach';
import ProtectionEditor from './protection-editor';
import OrderTicket from './order-ticket';
import { useEffect, useState, useRef } from 'react';
import {
  ArrowUpRight,
  ArrowRight,
  Shield,
  Lock,
  Target,
  Check,
  Activity,
  LayoutDashboard,
  ChartCandlestick,
  BookOpen,
  Trophy,
  Radio,
  Flag,
} from 'lucide-react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from './ui/tabs';
import { Progress } from './ui/progress';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from './ui/dialog';
import MarketChart from './market-chart';
import Handbook from './handbook';
import { progression, MAX_LEVEL } from '../domain/progression';
import type { Candle } from '../domain/market';
import { type Player } from '../domain/trading';
type Snapshot = {
  player: Player | null;
  tick: number;
  scenario?: string;
  scenarioPending?: boolean;
  price: number;
  candles: Candle[];
  candles5: Candle[];
  account: {
    equity: number;
    unrealized: number;
    realized: number;
    marketValue: number;
  } | null;
};
const money = (c: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(
    c / 100,
  );
const signed = (c: number) => (c >= 0 ? '+' : '−') + money(Math.abs(c));
export default function Game() {
  const [data, setData] = useState<Snapshot | null>(null),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [name, setName] = useState(''),
    [experience, setExperience] = useState('Never traded'),
    [view, setView] = useState('terminal'),
    [timeframe, setTimeframe] = useState(1),
    [celebrate, setCelebrate] = useState(false),
    [notice, setNotice] = useState(''),
    [rewardTitle, setRewardTitle] = useState('Make your first trade');
  const firstLoad = useRef(true);
  const latest = useRef<Snapshot | null>(null);
  const requestVersion = useRef(0),
    pending = useRef(false);
  useEffect(() => {
    let stopped = false;
    const refresh = async () => {
      if (pending.current) return;
      const version = requestVersion.current;
      try {
        const r = await gameRequest('/api/game');
        if (!r.ok) throw new Error('Connection interrupted. Reconnecting…');
        const d = (await r.json()) as Snapshot;
        if (!stopped && version === requestVersion.current) {
          const previous = latest.current;
          if (previous?.player?.position && !d.player?.position) {
            const closed = d.player?.trades[0];
            if (closed?.id === previous.player.position.id) {
              setNotice(
                closed.exitReason === 'stop_loss'
                  ? 'STOP-LOSS TRIGGERED · Result saved'
                  : closed.exitReason === 'take_profit'
                    ? 'TAKE-PROFIT TRIGGERED · Result saved'
                    : 'POSITION CLOSED · Result saved',
              );
            }
          }
          if (
            previous?.player &&
            d.player &&
            progression(d.player).level > progression(previous.player).level
          ) {
            setRewardTitle('Practice complete');
            setCelebrate(true);
          }
          latest.current = d;
          setData(d);
          if (firstLoad.current) {
            firstLoad.current = false;
            const current = progression(d.player || 0).current;
            if (current && !d.player?.completedLessons?.includes(current.id))
              setView('handbook');
          }
          setError((current) =>
            current.startsWith('Connection') ? '' : current,
          );
        }
      } catch (e) {
        if (!stopped)
          setError(e instanceof Error ? e.message : 'Connection unavailable.');
      }
    };
    void refresh();
    const timer = setInterval(refresh, 1000);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, []);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 4000);
    return () => clearTimeout(timer);
  }, [notice]);
  async function act(body: Record<string, unknown>) {
    if (pending.current) return;
    pending.current = true;
    requestVersion.current++;
    setBusy(true);
    setError('');
    try {
      const r = await gameRequest('/api/game', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const result = await r.json();
      if (!r.ok)
        throw new Error(
          (result as { error?: string }).error || 'Unable to place order.',
        );
      const next = result as Snapshot;
      if (
        next.player &&
        progression(next.player).level > progression(data?.player || 0).level
      ) {
        setRewardTitle(
          body.action === 'lesson'
            ? 'Field exercise complete'
            : 'Make your first trade',
        );
        setCelebrate(true);
      }
      latest.current = next;
      if (
        body.action === 'buy' &&
        next.player &&
        needsFirstTradeGuide(next.player)
      ) {
        flushSync(() => setData(next));
        const guide = document.getElementById('first-trade-guide');
        guide?.scrollIntoView({ behavior: 'instant', block: 'center' });
        guide?.focus({ preventScroll: true });
      } else setData(next);
      if (body.action === 'protection')
        setNotice('Stop-loss and take-profit saved');
      if (body.action === 'buy')
        setNotice('BUY FILLED · Your position is live');
      if (body.action === 'close') setNotice('POSITION CLOSED · Result saved');
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'Connection lost. Check your position before retrying.',
      );
    } finally {
      pending.current = false;
      requestVersion.current++;
      setBusy(false);
    }
  }
  const progress = progression(data?.player || 0);
  const p = data?.player,
    acc = data?.account,
    price = data?.price || 0;
  const candles = timeframe === 1 ? data?.candles : data?.candles5;
  const first = data?.candles[0]?.open || 1,
    change = price ? ((price / 100 - first) / first) * 100 : 0;
  const header = (
    <header className="topbar">
      <div className="brand" aria-label="Project Alpha">
        <span className="alpha-mark">Λ</span>
        <span>
          PROJECT <b>ALPHA</b>
          <small>THE TRADING GAME</small>
        </span>
      </div>
      <div className="mode">
        <span className="live-dot" /> CAREER MODE{' '}
        <span className="muted">/</span>{' '}
        <span className="muted">SEASON ZERO</span>
      </div>
      <div className="identity">
        <span className="sim-badge">SIMULATION</span>
        <span className="avatar">
          {p?.username.slice(0, 2).toUpperCase() || 'PA'}
        </span>
        {p && (
          <span>
            {p.username}
            <small>LEVEL {progress.level} · CAREER</small>
          </span>
        )}
      </div>
    </header>
  );
  if (!p)
    return (
      <div className="app">
        {header}
        <main className="landing">
          <section className="landing-copy">
            <div className="eyebrow">
              <span className="live-dot" /> YOUR CAREER STARTS HERE
            </div>
            <h1>
              THE MARKET
              <br />
              IS YOUR <em>ARENA.</em>
            </h1>
            <p>
              $10,000. One market. Your first move.
              <br />
              Build your edge, one trade at a time.
            </p>
            <div className="onboarding">
              <label htmlFor="username">CHOOSE YOUR CALLSIGN</label>
              <input
                id="username"
                placeholder="e.g. CandleRunner"
                value={name}
                maxLength={20}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && name.trim().length >= 2)
                    void act({ action: 'create', username: name, experience });
                }}
              />
              <label htmlFor="experience">YOUR TRADING EXPERIENCE</label>
              <select
                id="experience"
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
              >
                {[
                  'Never traded',
                  'Beginner',
                  'Intermediate',
                  'Experienced',
                ].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
              <button
                className="primary"
                disabled={!data || busy || name.trim().length < 2}
                onClick={() =>
                  act({ action: 'create', username: name, experience })
                }
              >
                {busy
                  ? 'ENTERING THE ARENA…'
                  : data
                    ? 'START YOUR CAREER'
                    : 'CONNECTING…'}
                <ArrowRight size={18} />
              </button>
              {error && (
                <p role="alert" className="negative">
                  {error}
                </p>
              )}
              <small>
                Your progress saves to this browser’s player account.
              </small>
            </div>
            <div className="landing-meta">
              <span>
                <Shield size={16} /> 100% virtual capital
              </span>
              <span>
                <Target size={16} /> Learn by playing
              </span>
            </div>
          </section>
          <section className="landing-market">
            <div className="market-heading">
              <span className="coin">₿</span>
              <div>
                <h2>BTC / USD</h2>
                <small>YOUR FIRST MARKET</small>
              </div>
              <span className="muted">SYNTHETIC FEED</span>
            </div>
            <div className="landing-price">
              {money(price)}{' '}
              <span className="positive">{change.toFixed(2)}%</span>
            </div>
            {data && (
              <MarketChart candles={data.candles} player={null} timeframe={1} />
            )}
            <div className="first-mission">
              <Flag size={25} />
              <div>
                <small>MISSION 01</small>
                <h3>Make your first trade</h3>
                <p>Open a position. Follow the market. Close the trade.</p>
              </div>
              <b>TRADE XP</b>
            </div>
          </section>
        </main>
        <footer>
          PROJECT ALPHA is an educational trading simulation. No trades involve
          real financial assets and nothing within the game constitutes
          financial advice.
        </footer>
      </div>
    );
  const missionSteps = [
    'Open BTC / USD',
    'Buy your first position',
    'Watch your P&L move',
    'Close the position',
  ];
  const step = p.missionComplete ? 4 : p.position ? 3 : 1;
  return (
    <div className="app">
      {header}
      <nav className="nav">
        <button
          className={view === 'dashboard' ? 'active' : ''}
          onClick={() => setView('dashboard')}
        >
          <LayoutDashboard size={17} /> Overview
        </button>
        <button
          className={view === 'terminal' ? 'active' : ''}
          onClick={() => setView('terminal')}
        >
          <ChartCandlestick size={18} /> Trading terminal
        </button>
        <button
          className={view === 'handbook' ? 'active' : ''}
          onClick={() => setView('handbook')}
        >
          <BookOpen size={17} /> Handbook
        </button>
        <span className="nav-locked">
          <Lock size={14} /> Competitions <small>COMING LATER</small>
        </span>
        <div className="nav-right">
          <span className="live-dot" />{' '}
          {error ? 'RECONNECTING' : 'MARKET CONNECTED'}{' '}
          <span className="muted">10× SIMULATED TIME</span>
        </div>
      </nav>
      {needsFirstTradeGuide(p) && (
        <section
          id="first-trade-guide"
          tabIndex={-1}
          className="first-trade-guide"
          aria-label="Your first trade guide"
        >
          <div>
            <small>
              YOUR FIRST TRADE · {p.position ? 'STEP 2 OF 2' : 'STEP 1 OF 2'}
            </small>
            <h2>
              {p.position
                ? 'You bought Bitcoin! Now watch its value.'
                : 'Start here: buy your first Bitcoin'}
            </h2>
            <p>
              {p.position
                ? `Your profit or loss so far: ${signed(acc?.unrealized || 0)}. Close means selling your Bitcoin back for practice money.`
                : 'We will help you buy a small amount with virtual money. No real money is involved.'}
            </p>
            {p.position && (
              <p>
                {(data?.tick || 0) - p.position.tick < 12
                  ? `Watch the price for ${Math.max(0, 12 - ((data?.tick || 0) - p.position.tick))} more seconds to meet the practice time. You can close earlier if you want.`
                  : 'You have watched the price long enough. Try closing your trade — it does not need to be a winner to count.'}
              </p>
            )}
          </div>
          {p.position ? (
            <button
              className="primary tutorial-target"
              disabled={busy}
              onClick={() => act({ action: 'close', id: crypto.randomUUID() })}
            >
              SELL BITCOIN · CLOSE TRADE
            </button>
          ) : (
            <button
              className="primary"
              onClick={() => {
                flushSync(() => setView('terminal'));
                const button = document.getElementById('first-trade-buy');
                button?.scrollIntoView({
                  behavior: 'instant',
                  block: 'center',
                });
                button?.focus({ preventScroll: true });
              }}
            >
              SHOW ME WHERE TO BUY ↓
            </button>
          )}
        </section>
      )}
      <section className="account-strip">
        <div>
          <small>ACCOUNT EQUITY</small>
          <strong>{money(acc?.equity || 0)}</strong>
        </div>
        <div>
          <small>AVAILABLE BALANCE</small>
          <strong>{money(p.cash)}</strong>
        </div>
        <div>
          <small>UNREALIZED P&L</small>
          <strong
            className={(acc?.unrealized || 0) >= 0 ? 'positive' : 'negative'}
          >
            {signed(acc?.unrealized || 0)}
          </strong>
        </div>
        <div>
          <small>REALIZED P&L</small>
          <strong
            className={(acc?.realized || 0) >= 0 ? 'positive' : 'negative'}
          >
            {signed(acc?.realized || 0)}
          </strong>
        </div>
        <div className="level-progress">
          <div>
            <span className="level-hex">
              {String(progress.level).padStart(2, '0')}
            </span>
            <span>
              <small>TRADER LEVEL</small>
              <b>Level {progress.level}</b>
            </span>
            <small>{p.xp} TOTAL XP</small>
          </div>
          <Progress value={progress.percent} aria-label="XP progress" />
          <small>
            {progress.earned} / {progress.ceiling} XP ·{' '}
            {progress.complete
              ? 'Course completed'
              : `${progress.remaining} XP to ${progress.level === MAX_LEVEL - 1 ? 'course completion' : `level ${progress.level + 1}`}`}
          </small>
        </div>
      </section>
      <section className="xp-journey">
        <div>
          <BookOpen size={22} />
          <span>
            <b>
              {progress.complete
                ? 'COURSE COMPLETED'
                : progress.level === 1
                  ? 'NEXT UNLOCK: SUPPORT & RESISTANCE'
                  : `UNLOCKED: ${progress.current?.title.toUpperCase()}`}
            </b>
            <small>
              {progress.complete
                ? 'All course steps completed. Review your handbook and keep practicing in the simulator.'
                : progress.level === 1
                  ? 'Complete your first trade to earn 50 XP and open your first chart lesson.'
                  : `Complete the ${progress.current?.title} lesson, then trade to earn XP. ${progress.next ? `Next: ${progress.next.title}.` : 'Complete the final mission.'}`}
            </small>
          </span>
        </div>
        <button onClick={() => setView('handbook')}>
          OPEN HANDBOOK <ArrowRight size={17} />
        </button>
      </section>
      {view === 'handbook' ? (
        <Handbook
          key={progress.level}
          player={p}
          busy={busy}
          error={error}
          initialLesson={progress.current?.id}
          onComplete={(lesson, answer) =>
            act({ action: 'lesson', lesson, answer, id: crypto.randomUUID() })
          }
        />
      ) : view === 'dashboard' ? (
        <main className="dashboard">
          <div className="eyebrow">CAREER / CHAPTER 01</div>
          <h1>
            WELCOME BACK,
            <br />
            <em>{p.username.toUpperCase()}.</em>
          </h1>
          <p>Your edge starts with experience. Get back into the market.</p>
          <div className="dashboard-grid">
            <section className="panel">
              <Target className="positive" />
              <small>CURRENT MISSION</small>
              <h2>
                {p.missionComplete
                  ? 'First mission complete'
                  : 'Make your first trade'}
              </h2>
              <p>
                {p.missionComplete
                  ? 'Your next chapter is ready in the handbook. Complete its chart exercise, then practice with trades.'
                  : 'Take a position in BTC/USD, follow its P&L and close it to earn your first 50 XP.'}
              </p>
              <button className="primary" onClick={() => setView('terminal')}>
                ENTER TERMINAL <ArrowUpRight size={18} />
              </button>
            </section>
            <section className="panel">
              <Trophy className="positive" />
              <small>YOUR CAREER</small>
              <h2>LEVEL {progress.level}</h2>
              <p>
                {p.xp} XP earned · {p.trades.length} closed trades
              </p>
              <p>
                First mission {p.missionComplete ? 'completed' : 'in progress'}
                <br />
                Ranked competitions arrive in a later chapter.
              </p>
            </section>
          </div>
        </main>
      ) : (
        <main className="terminal">
          <aside className="watchlist">
            <div className="section-label">
              WATCHLIST <span>01</span>
            </div>
            <div className="watch-selected">
              <div>
                <span className="coin small-coin">₿</span>
                <b>BTC/USD</b>
                <span className="positive">●</span>
              </div>
              <div>
                <span>Bitcoin</span>
                <strong>{money(price)}</strong>
              </div>
              <small className={change >= 0 ? 'positive' : 'negative'}>
                {change >= 0 ? '+' : ''}
                {change.toFixed(2)}%{' '}
                <span className="muted">visible session</span>
              </small>
            </div>
            <div className="watch-note">
              <Lock size={16} />
              <p>
                More markets.
                <br />
                More possibilities.
              </p>
              <small>Expand your universe in future career chapters.</small>
            </div>
            <div className="chapter-mini">
              <small>YOUR JOURNEY</small>
              <span>
                01 <span className="muted">/ 09</span>
              </span>
              <h3>The first trade</h3>
              <Progress
                value={(step / 4) * 100}
                aria-label="Chapter progress"
              />
            </div>
            <div className="bottom-note">
              <Shield size={16} />
              <span>
                Virtual funds.
                <br />
                Real experience.
              </span>
            </div>
          </aside>
          <section className="center">
            <div className="chart-header">
              <div className="market-heading">
                <span className="coin">₿</span>
                <div>
                  <h2>
                    BTC / USD{' '}
                    <span className="market-tag">
                      {p.position?.side === 'short' ||
                      (p.position?.leverage || 1) > 1
                        ? 'MARGIN'
                        : 'SPOT'}
                    </span>
                  </h2>
                  <small>Bitcoin · Simulated exchange</small>
                </div>
              </div>
              <div className="quote">
                <strong>{money(price)}</strong>
                <span className={change >= 0 ? 'positive' : 'negative'}>
                  {change >= 0 ? '+' : ''}
                  {change.toFixed(2)}%
                </span>
              </div>
            </div>
            <div className="chart-toolbar">
              <div className="timeframes">
                {[1, 5].map((t) => (
                  <button
                    key={t}
                    className={timeframe === t ? 'selected' : ''}
                    onClick={() => setTimeframe(t)}
                  >
                    {t}m
                  </button>
                ))}
              </div>
              <span>
                <ChartCandlestick size={15} /> Candles
              </span>
              <span>
                <Lock size={13} /> Indicators
              </span>
              <span className="chart-feed">
                <Radio size={13} /> SYNTHETIC LIVE
              </span>
            </div>
            {candles && (
              <>
                <LessonCoach player={p} tick={data?.tick || 720} />
                <MarketChart
                  candles={candles}
                  player={p}
                  timeframe={timeframe}
                  busy={busy}
                  onDrawingsChange={(drawings) =>
                    act({
                      action: 'drawings',
                      drawings,
                      id: crypto.randomUUID(),
                    })
                  }
                />
              </>
            )}
            <div className="chart-foot">
              <span>Scroll to zoom · Drag to pan · Hover to inspect</span>
              <a
                href="https://www.tradingview.com/lightweight-charts/"
                target="_blank"
                rel="noreferrer"
              >
                Charts by TradingView
              </a>
            </div>
            <Tabs defaultValue="positions" className="positions">
              <TabsList variant="line">
                <TabsTrigger value="positions">
                  Positions <span className="count">{p.position ? 1 : 0}</span>
                </TabsTrigger>
                <TabsTrigger value="history">
                  Trade history <span className="count">{p.trades.length}</span>
                </TabsTrigger>
              </TabsList>
              <TabsContent value="positions">
                {p.position ? (
                  <div className="position-row">
                    <div>
                      <small>MARKET / SIDE</small>
                      <b>
                        BTC/USD{' '}
                        <span className="positive">
                          {p.position.side === 'short' ? 'SHORT' : 'LONG'}
                        </span>
                      </b>
                    </div>
                    <div>
                      <small>SIZE</small>
                      <b>{p.position.quantity / 1e8} BTC</b>
                    </div>
                    <div>
                      <small>ENTRY PRICE</small>
                      <b>{money(p.position.entry)}</b>
                    </div>
                    <div>
                      <small>UNREALIZED P&L</small>
                      <b
                        className={
                          (acc?.unrealized || 0) >= 0 ? 'positive' : 'negative'
                        }
                      >
                        {signed(acc?.unrealized || 0)}
                      </b>
                    </div>
                    <button
                      className="close-button"
                      disabled={busy}
                      onClick={() =>
                        act({ action: 'close', id: crypto.randomUUID() })
                      }
                    >
                      Close position <ArrowUpRight size={15} />
                    </button>
                  </div>
                ) : (
                  <div className="empty-position">
                    <Activity size={25} />
                    <div>
                      <b>
                        {p.missionComplete
                          ? 'Ready for your next move?'
                          : 'Your first position starts here.'}
                      </b>
                      <p>Choose a BTC amount and place a buy order.</p>
                    </div>
                  </div>
                )}
              </TabsContent>
              <TabsContent value="history">
                {p.trades.length ? (
                  <div className="history-list">
                    {p.trades.map((t) => (
                      <div className="history-row" key={t.id}>
                        <b>
                          BTC/USD{' '}
                          <span className="positive">
                            {t.side === 'short' ? 'SHORT' : 'LONG'} ·{' '}
                            {t.leverage || 1}×
                          </span>
                        </b>
                        <span>{t.quantity / 1e8} BTC</span>
                        <span>
                          {money(t.entry)} → {money(t.exit)}
                        </span>
                        <b className={t.pnl >= 0 ? 'positive' : 'negative'}>
                          {signed(t.pnl)}
                        </b>
                        <details className="trade-review">
                          <summary>
                            {t.exitReason === 'stop_loss'
                              ? 'Stop-loss triggered'
                              : t.exitReason === 'take_profit'
                                ? 'Take-profit triggered'
                                : t.exitReason === 'liquidation'
                                  ? 'Liquidated'
                                  : 'Review trade'}{' '}
                            · +{t.xp || 0} XP
                          </summary>
                          <p>
                            {t.plan ||
                              'No plan recorded for this earlier trade.'}
                          </p>
                          <small>
                            {t.reason?.includes('20-character')
                              ? 'Earlier trade · mission credit updated to current rules'
                              : t.reason}
                          </small>
                        </details>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-position">
                    <BookOpen size={25} />
                    <p>
                      Your closed trades will appear here, including all fees.
                    </p>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </section>
          <aside className="order-column">
            <section className="mission market-scenario">
              <div className="eyebrow">LESSON MARKET · SIMULATED</div>
              <h3>{data?.scenario}</h3>
              <p>
                {data?.scenarioPending
                  ? 'The updated lesson market starts after this position closes. Your existing trade keeps its original price path.'
                  : 'The market changes with your lessons. Observe price and volume; a setup can succeed or fail.'}
              </p>
            </section>
            {p.position ? (
              <ProtectionEditor
                key={p.position.id}
                player={p}
                price={price}
                busy={busy}
                onSave={act}
              />
            ) : (
              <OrderTicket player={p} price={price} busy={busy} onOrder={act} />
            )}
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <section className="mission">
              <h3>Practice progress</h3>
              <p>
                {progress.level === 1
                  ? 'First trade tutorial'
                  : p.completedLessons?.includes(progress.current?.id || '')
                    ? '✓ Theory complete'
                    : 'Read and complete the current lesson first'}
              </p>
              <p>
                {progress.earned} / {progress.ceiling} XP · {progress.trades} /{' '}
                {progress.requiredTrades} mission trades
              </p>
              <p>{practicePrompt(progress.current?.id)}</p>
              <p className="practice-checklist">
                Mission checklist:{' '}
                {p.completedLessons?.includes(progress.current?.id || '') ||
                progress.level === 1
                  ? '✓'
                  : '○'}{' '}
                lesson ·{' '}
                {progress.trades >= progress.requiredTrades ? '✓' : '○'}{' '}
                {progress.requiredTrades} qualifying trades
                {progress.level === 5
                  ? ' (SHORT)'
                  : progress.level === 7
                    ? ' (2× or 5×)'
                    : progress.level >= 27
                      ? ' (active stop-loss required)'
                      : ''}{' '}
                · {progress.remaining === 0 ? '✓' : '○'} XP target. Drawings and
                journal entries do not award XP.
              </p>
              <p>
                {tradeXpRate(progress.level).base} XP per trade · +
                {tradeXpRate(progress.level).bonus} for a net win. Rewards grow
                with your level. Hold at least 12 seconds, use $100+ exposure.
                One reward per 15 seconds. Qualifying trades count
                automatically; complete the lesson to level up. The journal is
                optional.
              </p>
              {p.trades[0] && (
                <p>
                  Last close: +{p.trades[0].xp || 0} XP ·{' '}
                  {p.trades[0].reason?.includes('20-character')
                    ? 'Earlier trade · mission credit updated to current rules'
                    : p.trades[0].reason || 'Earlier trade'}
                </p>
              )}
            </section>
            {p.missionComplete ? (
              <section className="mission">
                <div className="eyebrow">
                  <Target size={15} />
                  {progress.complete
                    ? 'CAREER COMPLETE'
                    : `MISSION ${progress.level}`}
                </div>
                <h3>
                  {progress.complete
                    ? 'Course completed.'
                    : progress.current?.title}
                </h3>
                <p>
                  {progress.complete
                    ? 'All lessons remain in your handbook. Keep practicing in simulation.'
                    : progress.current?.description}
                </p>
                <p className="mission-xp-note">
                  {progress.complete
                    ? 'All career steps completed. This is not a real-money trading certification.'
                    : 'Complete the lesson and earn trade XP by practicing in the terminal.'}
                </p>
                <button
                  className="primary"
                  onClick={() => {
                    setView('handbook');
                    window.scrollTo(0, 0);
                  }}
                >
                  {progress.complete ? 'REVIEW HANDBOOK' : 'START MISSION'}
                  <ArrowRight size={16} />
                </button>
                {!progress.complete && (
                  <div className="mission-reward">
                    <span>PRACTICE TO PROGRESS</span>
                    <strong>TRADE XP</strong>
                  </div>
                )}
              </section>
            ) : (
              <section className="mission">
                <div className="eyebrow">
                  <Target size={15} />{' '}
                  {p.missionComplete ? 'MISSION COMPLETE' : 'ACTIVE MISSION'}{' '}
                  <span>01</span>
                </div>
                <h3>
                  Make your
                  <br />
                  first trade.
                </h3>
                <p>
                  The first step is taking a position.
                  <br />
                  The second is knowing how to exit.
                </p>
                <ol>
                  {missionSteps.map((s, i) => (
                    <li key={s} className={i < step ? 'done' : ''}>
                      <span>{i < step ? <Check size={12} /> : i + 1}</span>
                      {s}
                    </li>
                  ))}
                </ol>
                <div className="mission-reward">
                  <span>
                    <Trophy size={15} /> MISSION REWARD
                  </span>
                  <strong>TRADE XP</strong>
                </div>
              </section>
            )}
          </aside>
        </main>
      )}
      <footer>
        <span className="live-dot" /> SIMULATION ONLY{' '}
        <span>All funds and trades are virtual. No financial advice.</span>
        <span className="footer-right">
          PROJECT ALPHA <span className="muted">/</span> FIRST PLAYABLE
        </span>
      </footer>
      {notice && (
        <output className="toast">
          <Check size={19} />
          {notice}
        </output>
      )}
      <Dialog open={celebrate} onOpenChange={setCelebrate}>
        <DialogContent showCloseButton={false} className="reward-modal">
          <div className="reward-icon">
            <Trophy size={40} />
          </div>
          <div className="eyebrow">MISSION COMPLETE</div>
          <DialogTitle id="mission-title">
            {rewardTitle.toUpperCase()}
          </DialogTitle>
          <div className="xp-reward">
            LEVEL <span>{progress.level}</span>
          </div>
          <DialogDescription>
            {progress.complete
              ? 'You completed the full game curriculum. Your handbook stays unlocked. This is not a certification of real-money trading readiness.'
              : `Unlocked: ${progress.current?.title}. A short explanation and practical example are ready in your handbook.`}
          </DialogDescription>
          <div className="level-up">
            LEVEL UP <ArrowRight size={17} />{' '}
            <b>
              {progress.complete
                ? 'COURSE COMPLETED'
                : `LEVEL ${progress.level}`}
            </b>
          </div>
          <button
            className="primary"
            onClick={() => {
              setCelebrate(false);
              setView('handbook');
              window.scrollTo(0, 0);
            }}
          >
            OPEN HANDBOOK <ArrowRight size={18} />
          </button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
