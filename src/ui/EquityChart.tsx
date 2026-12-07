import { formatUsd } from '../format';

export function EquitySpark({ points }: { points: number[] }) {
  if (points.length < 2) return null;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = Math.max(1, max - min);
  const path = points
    .map((point, index) => {
      const x = (index / (points.length - 1)) * 120;
      const y = 28 - ((point - min) / span) * 24;
      return `${index === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <svg className="spark" viewBox="0 0 120 32" aria-label="Equity">
      <path d={path} />
    </svg>
  );
}

export function EquityChart({
  low,
  high,
}: {
  low: number[];
  high: number[];
}) {
  const all = [...low, ...high];
  const min = Math.min(...all);
  const max = Math.max(...all);
  const span = Math.max(1, max - min);
  const width = 640;
  const height = 240;
  const pathOf = (points: number[]) =>
    points
      .map((point, index) => {
        const x = (index / Math.max(1, points.length - 1)) * (width - 24) + 12;
        const y = 16 + ((max - point) / span) * (height - 32);
        return `${index === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  return (
    <figure className="equity">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Equity-curves voor 1% en 5% risk">
        <path d={pathOf(low)} className="eq-low" />
        <path d={pathOf(high)} className="eq-high" />
      </svg>
      <figcaption>
        <span><i className="swatch low" /> 1% eindigt op {formatUsd(low[low.length - 1] ?? 0)}</span>
        <span><i className="swatch high" /> 5% eindigt op {formatUsd(high[high.length - 1] ?? 0)}</span>
      </figcaption>
    </figure>
  );
}
