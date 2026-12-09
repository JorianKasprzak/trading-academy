/* SVG charts use role=img to expose an accessible name. */
/* eslint-disable jsx-a11y/prefer-tag-over-role */
'use client';
import { useState, useEffect } from 'react';
import { BookOpen, Lock, Check, ArrowRight } from 'lucide-react';
import { lessons, progression, type LessonId } from '../domain/progression';
import type { Player } from '../domain/trading';
import { curriculum } from '../domain/curriculum';
import CourseLab from './course-lab';
import LessonDepth from './lesson-depth';
import RiskReview from './risk-review';
import RiskExample from './risk-example';
import { beginnerLessons } from '../domain/beginner-lessons';
const pricePath = [
  104, 102, 100.5, 103, 108, 109.5, 107, 103, 100.8, 104, 108, 109.3, 106, 101,
  100.4, 105, 109, 110, 108, 105,
];
function ExampleChart({
  kind,
  selected,
  onSelect,
}: {
  kind: LessonId;
  selected: number[];
  onSelect: (n: number) => void;
}) {
  const volumes = [20, 25, 18, 23, 24, 30, 84, 34, 22, 26];
  const y = (p: number) => 250 - (p - 98) * 15;
  return (
    <div className="lesson-visual">
      <div className="lesson-chart-label">
        FICTIONAL MARKET · ANNOTATED EXAMPLE{' '}
        <span>{kind === 'volume' ? '1 CANDLE = 1 HOUR' : 'PRICE IN USD'}</span>
      </div>
      <svg
        viewBox="0 0 700 310"
        role="img"
        aria-label={
          kind === 'zones'
            ? 'Price repeatedly rebounds around $100 and turns lower around $110.'
            : 'Price candles above their corresponding volume bars. Candle 7 has the highest volume.'
        }
      >
        {[100, 105, 110].map((p) => (
          <g key={p}>
            <line
              x1="35"
              x2="620"
              y1={y(p)}
              y2={y(p)}
              stroke="#293844"
              strokeDasharray="4 5"
            />
            <text x="635" y={y(p) + 5} fill="#9bacbd" fontSize="14">
              ${p}
            </text>
          </g>
        ))}
        {kind === 'zones' && (
          <>
            <rect
              x="35"
              y={y(111)}
              width="585"
              height="30"
              fill="#ed718722"
              stroke="#ed7187"
            />
            <rect
              x="35"
              y={y(101)}
              width="585"
              height="30"
              fill="#adf16b22"
              stroke="#adf16b"
            />
            <text x="42" y={y(111) - 8} fill="#ed7187" fontSize="14">
              Resistance area · repeated reversals
            </text>
            <text x="42" y={y(99) + 23} fill="#adf16b" fontSize="14">
              Support area · repeated rebounds
            </text>
          </>
        )}
        {(kind === 'volume' ? pricePath.slice(0, 10) : pricePath).map(
          (close, i) => {
            const open = i ? pricePath[i - 1] : 105,
              x = 50 + i * (kind === 'volume' ? 55 : 28),
              color = close >= open ? '#adf16b' : '#ed7187';
            return (
              <g key={i}>
                <line
                  x1={x}
                  x2={x}
                  y1={y(Math.max(open, close) + 0.5)}
                  y2={y(Math.min(open, close) - 0.5)}
                  stroke={color}
                />
                <rect
                  x={x - 5}
                  y={y(Math.max(open, close))}
                  width="10"
                  height={Math.max(2, Math.abs(close - open) * 15)}
                  fill={color}
                />
                {kind === 'volume' && (
                  <>
                    <rect
                      x={x - 12}
                      y={295 - volumes[i] * 0.6}
                      width="24"
                      height={volumes[i] * 0.6}
                      fill={selected[0] === i ? '#adf16b' : '#658da6'}
                    />
                    <text x={x - 4} y="309" fill="#b5c5d5" fontSize="12">
                      {i + 1}
                    </text>
                  </>
                )}
              </g>
            );
          },
        )}
      </svg>
      {kind === 'volume' && (
        <div
          className="volume-select"
          aria-label="Select a candle to inspect its volume"
        >
          {volumes.map((v, i) => (
            <button
              key={i}
              className={selected[0] === i ? 'chosen' : ''}
              onClick={() => onSelect(i)}
              aria-pressed={selected[0] === i}
              aria-label={`Candle ${i + 1}, volume ${v} example coins`}
            >
              {i + 1}
              <small>{v}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
export default function Handbook({
  player,
  busy,
  error,
  onComplete,
  initialLesson,
}: {
  player: Player;
  busy: boolean;
  error: string;
  onComplete: (lesson: LessonId, answer: number[]) => Promise<void>;
  initialLesson?: LessonId;
}) {
  const progress = progression(player),
    [selected, setSelected] = useState<LessonId>(
      initialLesson || progress.current?.id || 'zones',
    ),
    [answers, setAnswers] = useState<number[]>([]),
    [feedback, setFeedback] = useState(''),
    [showBreak, setShowBreak] = useState(false);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [selected]);
  const courseModule = curriculum.find((m) => m.id === selected);
  const lesson = lessons.find((l) => l.id === selected)!,
    unlocked =
      progress.level >= lesson.level ||
      player.completedLessons?.includes(selected),
    done = player.completedLessons?.includes(selected),
    ready = courseModule
      ? answers.length === courseModule.fields.length &&
        answers.every(Number.isFinite)
      : selected === 'zones'
        ? answers[0] === 100 && answers[1] === 110
        : selected === 'volume'
          ? answers[0] === 6
          : answers[0] === 0.1;
  function choose(n: number) {
    setFeedback('');
    if (selected === 'zones') {
      const step = answers[0] === 100 ? 1 : 0;
      if (n === (step === 0 ? 100 : 110))
        setAnswers(step === 0 ? [100] : [100, 110]);
      else
        setFeedback(
          step === 0
            ? 'Look for the lower area where price bounced upward several times.'
            : 'Look for the upper area where several rallies turned downward.',
        );
    } else {
      setAnswers([n]);
      if (selected === 'volume' && n !== 6)
        setFeedback(
          'Compare bar heights. Choose the candle with the most coins traded.',
        );
    }
  }
  return (
    <main className="handbook">
      <div className="handbook-heading">
        <div>
          <div className="eyebrow">
            <BookOpen size={16} /> YOUR TRADING HANDBOOK
          </div>
          <h1>
            Build your edge.
            <br />
            <em>One concept at a time.</em>
          </h1>
          <p>
            Short explanations. Chart examples. Practice that unlocks your next
            chapter.
          </p>
        </div>
        <div className="handbook-count">
          <strong>
            {(player.completedLessons || []).length} / {lessons.length}
          </strong>
          <span>FIELD EXERCISES COMPLETED</span>
          <a href="/course-roadmap.md" download>
            Download course plan ↗
          </a>
        </div>
      </div>
      <div className="handbook-layout">
        <nav className="lesson-nav" aria-label="Handbook chapters">
          <div className="lesson-basics">
            <Check size={17} /> Level 1 · Your first trade
            <small>
              Buy opens a trade. Close sells your BTC. Profit or loss is the
              difference after costs.
            </small>
          </div>
          {lessons.map((l) => (
            <button
              key={l.id}
              className={selected === l.id ? 'selected' : ''}
              onClick={() => {
                setSelected(l.id);
                setAnswers([]);
                setFeedback('');
                setShowBreak(false);
              }}
            >
              <small>
                {l.level >= 27 ? 'ADVANCED · ' : 'FOUNDATIONS · '}LEVEL{' '}
                {l.level}
              </small>
              <b>{l.title}</b>
              <span>
                {player.completedLessons?.includes(l.id) ? (
                  <>
                    <Check size={14} /> Completed · review anytime
                  </>
                ) : progress.level < l.level ? (
                  <>
                    <Lock size={14} /> Unlock at level {l.level}
                  </>
                ) : (
                  <>Available · theory check</>
                )}
              </span>
            </button>
          ))}
          <p className="future-chapters">
            The complete career path
            <small>
              {lessons.length + 1} playable steps · lessons plus trading
              practice. Completed chapters stay available.
            </small>
          </p>
        </nav>
        <article className="lesson-body">
          <div className="eyebrow">
            LEVEL {lesson.level} / {lesson.tag}
          </div>
          <h2>{lesson.title}</h2>
          {!unlocked ? (
            <div className="locked-lesson">
              <Lock size={30} />
              <h3>Your next unlock is waiting.</h3>
              <p>
                Reach level {lesson.level} by completing the previous mission.
                This chapter will stay in your handbook once unlocked.
              </p>
            </div>
          ) : (
            <>
              {courseModule && (
                <CourseLab
                  module={courseModule}
                  answers={answers}
                  onAnswer={setAnswers}
                />
              )}
              {selected === 'zones' && (
                <>
                  {beginnerLessons.zones.concepts.map((text) => (
                    <p key={text}>{text}</p>
                  ))}
                  <ExampleChart
                    kind="zones"
                    selected={answers}
                    onSelect={choose}
                  />
                  <div className="lesson-takeaways">
                    <div>
                      <b>1 · Find the reactions</b>
                      <p>
                        Price bounced several times around $100. Upward moves
                        turned lower around $110.
                      </p>
                    </div>
                    <div>
                      <b>2 · Think in zones</b>
                      <p>
                        Here we mark $99–101 and $109–111. Real charts rarely
                        turn at exactly the same price.
                      </p>
                    </div>
                  </div>
                  <button
                    className="scenario-toggle"
                    onClick={() => setShowBreak(!showBreak)}
                  >
                    {showBreak ? 'Hide' : 'Show'} what happens if support breaks{' '}
                    <ArrowRight size={16} />
                  </button>
                  {showBreak && (
                    <div className="break-example">
                      <svg
                        viewBox="0 0 650 130"
                        role="img"
                        aria-label="Illustrative line chart: price breaks below the 99 to 101 support zone and continues to 96"
                      >
                        <rect
                          x="15"
                          y="40"
                          width="525"
                          height="25"
                          fill="#adf16b19"
                          stroke="#adf16b"
                        />
                        <polyline
                          points="15,20 80,49 140,24 200,50 270,22 340,54 400,92 460,65 525,116"
                          fill="none"
                          stroke="#ed7187"
                          strokeWidth="3"
                        />
                        <text x="555" y="57" fill="#adf16b">
                          $100
                        </text>
                        <text x="555" y="119" fill="#ed7187">
                          $96
                        </text>
                      </svg>
                      <p>
                        The same area can fail. After a break, some traders
                        watch former support as possible resistance. This is a
                        theory to test, not a rule or a promise of a rebound.
                      </p>
                    </div>
                  )}
                  <div className="field-exercise">
                    <small>FIELD EXERCISE · MARK THE TWO AREAS</small>
                    <h3>
                      {answers.length === 2
                        ? 'Both zones identified.'
                        : answers[0] === 100
                          ? 'Now select the resistance zone.'
                          : 'Select the support zone in this example.'}
                    </h3>
                    <div className="answer-buttons">
                      {[100, 105, 110].map((n) => (
                        <button
                          key={n}
                          aria-pressed={answers.includes(n)}
                          className={answers.includes(n) ? 'chosen' : ''}
                          onClick={() => choose(n)}
                        >
                          ${n - 1}–${n + 1}
                        </button>
                      ))}
                    </div>
                    <p>
                      Support and resistance are interpretations of past price
                      action. Either zone can break; neither tells you what must
                      happen next.
                    </p>
                  </div>
                </>
              )}
              {selected === 'volume' && (
                <>
                  {beginnerLessons.volume.concepts.map((text) => (
                    <p key={text}>{text}</p>
                  ))}
                  <p>{beginnerLessons.volume.example}</p>
                  <ExampleChart
                    kind="volume"
                    selected={answers}
                    onSelect={choose}
                  />
                  <div className="lesson-takeaways">
                    <div>
                      <b>Price answers “where?”</b>
                      <p>The candle shows how price moved during that hour.</p>
                    </div>
                    <div>
                      <b>Volume answers “how much?”</b>
                      <p>
                        The bar below shows how many coins were traded during
                        that same hour.
                      </p>
                    </div>
                  </div>
                  <div className="field-exercise">
                    <small>FIELD EXERCISE · INSPECT PARTICIPATION</small>
                    <h3>Select the candle with the highest volume.</h3>
                    <p>
                      Use the numbered bars above.{' '}
                      {answers[0] === 6
                        ? 'Candle 7 traded 84 example coins—far more activity than the surrounding candles. Its price fell: high volume can accompany selling pressure too.'
                        : 'Compare participation, rather than assuming the tallest bar means price must rise.'}
                    </p>
                  </div>
                  <p className="lesson-caveat">
                    Increased volume can add context to a price move, but cannot
                    guarantee a breakout or its direction. Volume is specific to
                    the venue and data source.
                  </p>
                </>
              )}
              {selected === 'risk' && (
                <>
                  <RiskExample />
                  <div className="field-exercise">
                    <small>TRY THE CALCULATION</small>
                    <h3>How much BTC fits a $100 risk budget?</h3>
                    <p>
                      Buy at $50,000 and stop at $49,000. For this exercise,
                      leave out fees. Divide $100 by the $1,000 distance.
                    </p>
                    <label htmlFor="risk-quantity">BTC amount</label>
                    <input
                      id="risk-quantity"
                      type="number"
                      min="0"
                      max="1"
                      step="0.01"
                      value={answers[0] ?? ''}
                      onChange={(e) => setAnswers([Number(e.target.value)])}
                    />
                    <p>
                      Planned price loss:{' '}
                      <b>${((answers[0] || 0) * 1000).toFixed(2)}</b> · Budget:
                      $100
                    </p>
                  </div>
                </>
              )}
              {!courseModule && <LessonDepth id={selected} />}
              <RiskReview id={selected} />
              {feedback && (
                <p className="lesson-feedback" role="alert">
                  {feedback}
                </p>
              )}
              {error && (
                <p className="error" role="alert">
                  {error}
                </p>
              )}
              <div className="lesson-completion">
                {done ? (
                  <p className="positive">
                    <Check size={18} /> Theory complete · practice with trades
                    to earn XP. Revisit anytime.
                  </p>
                ) : (
                  <button
                    className="primary"
                    disabled={!ready || busy}
                    onClick={() => onComplete(selected, answers)}
                  >
                    {busy ? 'SAVING…' : 'CHECK UNDERSTANDING'}
                    <ArrowRight size={18} />
                  </button>
                )}
                <small>
                  This check awards no XP. Practice trades in the terminal to
                  progress.
                </small>
              </div>
              <a
                className="lesson-source"
                href="https://www.fidelity.com/learning-center/trading-investing/technical-analysis/technical-indicator-guide"
                target="_blank"
                rel="noreferrer"
              >
                Further reading: Fidelity technical analysis guide ↗
              </a>
            </>
          )}
        </article>
      </div>
    </main>
  );
}
