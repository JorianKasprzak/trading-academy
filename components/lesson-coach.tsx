'use client';
/* SVG provides an accessible name for the educational diagram. */
/* eslint-disable jsx-a11y/prefer-tag-over-role */
import { EPISODE_TICKS } from '../domain/scenario-v3';
import { useState } from 'react';
import { beginnerLessons } from '../domain/beginner-lessons';
import LessonDepth from './lesson-depth';
import RiskReview from './risk-review';
import RiskExample from './risk-example';
import type { Player } from '../domain/trading';
import { progression } from '../domain/progression';
export default function LessonCoach({
  player,
  tick,
}: {
  player: Player;
  tick: number;
}) {
  const [open, setOpen] = useState(true),
    progress = progression(player),
    id = progress.current?.id || 'first',
    stage = player.marketStages?.at(-1),
    volume = id === 'volume';
  const phase =
    stage && stage.level === 3
      ? ((tick - stage.tick) %
          (stage.version === 3
            ? EPISODE_TICKS
            : stage.version === 2
              ? 120
              : 480)) /
        (stage.version === 3 ? EPISODE_TICKS : stage.version === 2 ? 120 : 480)
      : 0;
  const guide = beginnerLessons[id || ''];
  const title = guide?.title || 'Your first purchase';
  const steps = guide?.practice || [
    'Choose a small BTC amount.',
    'Buy and watch the price move.',
    'Close and review the profit or loss.',
  ];
  return (
    <section className="lesson-coach">
      <div className="coach-heading">
        <div>
          <small>ON-CHART LESSON · LEVEL {progress.level}</small>
          <h3>{title}</h3>
        </div>
        <button onClick={() => setOpen(!open)} aria-expanded={open}>
          {open ? 'Hide explanation' : 'Show explanation'}
        </button>
      </div>
      {open && (
        <>
          {(volume || id === 'zones') && (
            <svg
              viewBox="0 0 640 180"
              role="img"
              aria-label={
                volume
                  ? 'Example: resistance breakout with high volume, lower volume retest, then continuation.'
                  : 'Example: repeated reactions between a support and resistance zone.'
              }
            >
              <rect
                x="15"
                y="73"
                width="610"
                height="14"
                fill="#f4c56a"
                opacity=".15"
              />
              <line
                x1="15"
                y1="80"
                x2="625"
                y2="80"
                stroke="#f4c56a"
                strokeDasharray="6 4"
              />
              <text x="20" y="66" fill="#f4c56a" fontSize="11">
                RESISTANCE{volume ? ' → POSSIBLE SUPPORT' : ''}
              </text>
              <polyline
                points={
                  volume
                    ? '20,118 65,88 100,112 145,84 185,115 230,86 270,105 320,30 365,48 410,78 455,53 505,25 560,40 610,20'
                    : '20,115 65,82 110,117 155,85 200,116 245,82 290,119 335,83 380,117 425,80 470,115 520,85 570,119 610,87'
                }
                fill="none"
                stroke="#a8ed69"
                strokeWidth="3"
              />
              {volume ? (
                <>
                  <text x="285" y="16" fill="#dce7ef" fontSize="11">
                    BREAKOUT
                  </text>
                  <text x="393" y="103" fill="#dce7ef" fontSize="11">
                    RETEST
                  </text>
                  {[12, 15, 11, 16, 13, 15, 14, 42, 20, 12, 15, 22, 17, 24].map(
                    (h, i) => (
                      <rect
                        key={i}
                        x={20 + i * 44}
                        y={175 - h}
                        width="19"
                        height={h}
                        fill={i === 7 ? '#a8ed69' : '#435965'}
                      />
                    ),
                  )}
                  <text x="20" y="143" fill="#92a4b5" fontSize="10">
                    VOLUME
                  </text>
                </>
              ) : (
                <>
                  <rect
                    x="15"
                    y="111"
                    width="610"
                    height="14"
                    fill="#56cddd"
                    opacity=".15"
                  />
                  <text x="20" y="147" fill="#56cddd" fontSize="11">
                    SUPPORT
                  </text>
                </>
              )}
            </svg>
          )}
          <p>{guide?.concepts[0]}</p>
          <ol className="coach-steps">
            {steps.map((s, i) => (
              <li
                key={s}
                className={
                  volume && i === (phase < 0.375 ? 0 : phase < 0.625 ? 1 : 2)
                    ? 'coach-active'
                    : ''
                }
              >
                {s}
              </li>
            ))}
          </ol>
          {volume && (
            <p className="coach-now">
              Look at the practice chart now:{' '}
              {stage?.level !== 3
                ? 'close your current trade to start the volume scenario.'
                : phase < 0.375
                  ? 'look for repeated visits to the upper area.'
                  : phase < 0.52
                    ? 'compare the breakout and its volume with earlier candles.'
                    : phase < 0.7
                      ? 'watch whether price bounces at the old resistance on its return.'
                      : 'watch whether price continues higher or falls back below the area.'}{' '}
              Choose 1m to see the steps more clearly.
            </p>
          )}
          {id === 'risk' ? (
            <RiskExample />
          ) : (
            <div className="worked-example">
              <small>A SIMPLE EXAMPLE</small>
              <p>
                {guide?.example ||
                  'Buy for $100 and sell for $105: the price gain is $5. Trading costs come off that gain.'}
              </p>
            </div>
          )}
          {id && <LessonDepth id={id} />}
          <RiskReview id={id} />
          <small className="coach-caption">
            This is a practice example. Check whether the idea fits the current
            chart.
          </small>
        </>
      )}
    </section>
  );
}
