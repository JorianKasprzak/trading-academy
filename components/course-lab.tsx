/* SVG charts use role=img to expose an accessible name. */
/* eslint-disable jsx-a11y/prefer-tag-over-role */
'use client';
import { lessonTables } from '../domain/lesson-support';
import LessonDepth from './lesson-depth';
import type { CourseModule } from '../domain/curriculum';
function TrainingPlot({ module }: { module: CourseModule }) {
  const data = module.data || [],
    labels = module.labels || data.map((_, i) => String(i + 1));
  if (!data.length) return null;
  const min = Math.min(...data),
    max = Math.max(...data),
    range = max - min || 1;
  const x = (i: number) => 50 + i * (530 / Math.max(1, data.length - 1)),
    y = (n: number) => 230 - ((n - min) / range) * 175;
  if (module.chart === 'candle') {
    const [open, high, low, close] = data;
    return (
      <svg
        className="course-plot"
        viewBox="0 0 680 280"
        role="img"
        aria-label={`Candle: open ${open}, high ${high}, low ${low}, close ${close}`}
      >
        <line
          x1="240"
          x2="240"
          y1={y(high)}
          y2={y(low)}
          stroke="#adf16b"
          strokeWidth="3"
        />
        <rect
          x="205"
          y={y(close)}
          width="70"
          height={y(open) - y(close)}
          fill="#adf16b"
        />
        {['Open', 'High', 'Low', 'Close'].map((name, i) => (
          <g key={name}>
            <line
              x1="290"
              x2="395"
              y1={y(data[i])}
              y2={y(data[i])}
              stroke="#51677b"
              strokeDasharray="4 4"
            />
            <text x="415" y={y(data[i]) + 5} fill="#c8d8e8" fontSize="17">
              {name}: ${data[i]}
            </text>
          </g>
        ))}
      </svg>
    );
  }
  if (['profile', 'book', 'margin'].includes(module.chart || ''))
    return (
      <svg
        className="course-plot"
        viewBox={`0 0 680 ${Math.max(220, data.length * 48 + 30)}`}
        role="img"
        aria-label={data.map((v, i) => `${labels[i]}: ${v}`).join(', ')}
      >
        {data.map((v, i) => (
          <g key={i}>
            <text x="15" y={45 + i * 48} fill="#b3c9da" fontSize="14">
              {module.chart === 'margin' ? '' : '$'}
              {labels[i]}
            </text>
            <rect
              x="170"
              y={25 + i * 48}
              width={(v / Math.max(...data)) * 340}
              height="26"
              fill={v === Math.max(...data) ? '#adf16b' : '#64889e'}
            />
            <text
              x={180 + (v / Math.max(...data)) * 340}
              y={45 + i * 48}
              fill="#d1dfe8"
              fontSize="15"
            >
              {v}
            </text>
          </g>
        ))}
      </svg>
    );
  const points = data.map((v, i) => `${x(i)},${y(v)}`).join(' '),
    ma = data.map((_, i) =>
      i < 2 ? null : data.slice(i - 2, i + 1).reduce((a, b) => a + b, 0) / 3,
    );
  return (
    <svg
      className="course-plot"
      viewBox="0 0 680 290"
      role="img"
      aria-label={`${module.chart === 'equity' ? 'Equity' : 'Price'} path: ${data.join(', ')}${module.chart === 'sma' ? '. Gold line is the three-period simple moving average.' : ''}`}
    >
      {[0, 0.5, 1].map((t) => (
        <g key={t}>
          <line
            x1="35"
            x2="590"
            y1={55 + t * 175}
            y2={55 + t * 175}
            stroke="#283b49"
          />
          <text x="605" y={60 + t * 175} fontSize="13" fill="#8ba4b9">
            {(max - t * range).toFixed(1)}
          </text>
        </g>
      ))}
      <polyline points={points} fill="none" stroke="#adf16b" strokeWidth="3" />
      {module.chart === 'sma' && (
        <polyline
          points={ma
            .map((v, i) => (v === null ? '' : `${x(i)},${y(v)}`))
            .filter(Boolean)
            .join(' ')}
          fill="none"
          stroke="#f4bf6d"
          strokeWidth="3"
        />
      )}
      {data.map((v, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(v)} r="4" fill="#adf16b" />
          <text x={x(i) - 7} y="267" fill="#8da6ba" fontSize="13">
            {i + 1}
          </text>
        </g>
      ))}
      <text x="35" y="20" fill="#adf16b" fontSize="13">
        {module.chart === 'equity' ? 'ACCOUNT EQUITY' : 'PRICE'}
        {module.chart === 'sma' ? ' · GOLD = SMA(3)' : ''}
      </text>
    </svg>
  );
}
export default function CourseLab({
  module,
  answers,
  onAnswer,
}: {
  module: CourseModule;
  answers: number[];
  onAnswer: (a: number[]) => void;
}) {
  const table = lessonTables[module.id];
  return (
    <>
      <div className="concept-list">
        {module.concepts.map((c) => (
          <p key={c}>{c}</p>
        ))}
      </div>
      <div className="worked-example">
        <small>A SIMPLE EXAMPLE</small>
        <p>{module.example}</p>
      </div>
      {table && (
        <div className="lesson-table">
          <table>
            <caption>Example data · not a live market feed</caption>
            <thead>
              <tr>
                {table.headers.map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, i) => (
                <tr key={i}>
                  {row.map((cell, j) => (
                    <td key={j}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <LessonDepth id={module.id} />
      <section className="field-exercise">
        <small>
          MISSION {module.level} · {module.tag}
        </small>
        <h3>Try it yourself</h3>
        <p>{module.mission}</p>
        {module.chart && (
          <div className="lesson-visual">
            <div className="lesson-chart-label">
              PRACTICE DATA · NOT A REAL TRADE
            </div>
            <TrainingPlot module={module} />
          </div>
        )}
        <div className="lab-fields">
          {module.fields.map((label, i) => (
            <label key={label}>
              {label}
              <input
                type="number"
                step="0.01"
                value={Number.isFinite(answers[i]) ? answers[i] : ''}
                onChange={(e) => {
                  const next = Array.from(
                    { length: module.fields.length },
                    (_, j) => answers[j] ?? NaN,
                  );
                  next[i] =
                    e.target.value === '' ? NaN : Number(e.target.value);
                  onAnswer(next);
                }}
              />
            </label>
          ))}
        </div>
        <details className="mission-hint">
          <summary>Show a step-by-step hint</summary>
          <p>{module.hint}</p>
        </details>
        <p className="lab-feedback">
          Enter your answers. A wrong answer costs no money or XP. You can try
          again.
        </p>
      </section>
      {module.source && (
        <a
          className="lesson-source"
          href={module.source}
          target="_blank"
          rel="noreferrer"
        >
          Read more about this topic ↗
        </a>
      )}
    </>
  );
}
