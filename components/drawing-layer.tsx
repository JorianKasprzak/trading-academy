'use client';
/* Interactive SVG drawing surface; toolbar buttons and Escape provide tool controls. */
/* eslint-disable jsx-a11y/no-noninteractive-element-interactions */
import { useEffect, useRef, useState } from 'react';
import type { IChartApi, ISeriesApi, Logical } from 'lightweight-charts';
import type { ChartDrawing, DrawingPoint } from '../domain/drawings';
import type { Candle } from '../domain/market';
type Tool = 'cursor' | 'horizontal' | 'trend' | 'zone';
type ChartRef = { chart: IChartApi; series: ISeriesApi<'Candlestick'> };
export default function DrawingLayer({
  api,
  candles,
  timeframe,
  drawings,
  onChange,
  busy,
  guide,
}: {
  api: React.RefObject<ChartRef | null>;
  candles: Candle[];
  timeframe: number;
  drawings: ChartDrawing[];
  onChange: (d: ChartDrawing[]) => Promise<void>;
  busy: boolean;
  guide?: number;
}) {
  const [tool, setTool] = useState<Tool>('cursor'),
    [first, setFirst] = useState<DrawingPoint | null>(null),
    [hover, setHover] = useState<DrawingPoint | null>(null),
    [frame, setFrame] = useState<{
      width: number;
      items: {
        id: string;
        kind: string;
        x1: number;
        y1: number;
        x2: number;
        y2: number;
      }[];
      guide: number | null;
    }>({ width: 0, items: [], guide: null });
  const svg = useRef<SVGSVGElement>(null),
    down = useRef<{ x: number; y: number; p: DrawingPoint } | null>(null);
  const current = useRef({
    drawings,
    first,
    hover,
    tool,
    candles,
    timeframe,
    guide,
  });
  useEffect(() => {
    current.current = {
      drawings,
      first,
      hover,
      tool,
      candles,
      timeframe,
      guide,
    };
  }, [drawings, first, hover, tool, candles, timeframe, guide]);
  useEffect(() => {
    let id = 0,
      old = '';
    const refresh = () => {
      const r = api.current,
        c = current.current;
      if (r && c.candles.length) {
        const x = (p: DrawingPoint) =>
          r.chart
            .timeScale()
            .logicalToCoordinate(
              ((p.time - c.candles[0].time) / (c.timeframe * 60)) as Logical,
            ) ?? -10000;
        const y = (p: DrawingPoint) =>
          r.series.priceToCoordinate(p.price) ?? -10000;
        const items = [...c.drawings];
        if (c.first && c.hover && c.tool !== 'cursor')
          items.push({ id: 'preview', kind: c.tool, a: c.first, b: c.hover });
        const next = {
          width: r.chart.timeScale().width(),
          items: items.map((d) => ({
            id: d.id,
            kind: d.kind,
            x1: x(d.a),
            y1: y(d.a),
            x2: x(d.b || d.a),
            y2: y(d.b || d.a),
          })),
          guide: c.guide ? r.series.priceToCoordinate(c.guide) : null,
        };
        const key = JSON.stringify(next);
        if (key !== old) {
          old = key;
          setFrame(next);
        }
      }
      id = requestAnimationFrame(refresh);
    };
    id = requestAnimationFrame(refresh);
    return () => cancelAnimationFrame(id);
  }, [api]);
  const point = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = api.current,
      rect = svg.current?.getBoundingClientRect();
    if (!r || !rect || !candles.length) return null;
    const x = e.clientX - rect.left,
      y = e.clientY - rect.top;
    if (
      x < 0 ||
      x > r.chart.timeScale().width() ||
      y < 0 ||
      y > rect.height - 28
    )
      return null;
    const logical = r.chart.timeScale().coordinateToLogical(x),
      price = r.series.coordinateToPrice(y);
    return logical === null || price === null || price <= 0
      ? null
      : {
          time: Math.round(candles[0].time + logical * timeframe * 60),
          price: Math.round(price * 100) / 100,
        };
  };
  const commit = (a: DrawingPoint, b?: DrawingPoint) => {
    if (tool === 'cursor' || busy || drawings.length >= 40) return;
    void onChange([
      ...drawings,
      { id: crypto.randomUUID(), kind: tool, a, ...(b ? { b } : {}) },
    ]);
    setFirst(null);
    setHover(null);
    setTool('cursor');
    svg.current?.blur();
  };
  return (
    <>
      <fieldset className="drawing-toolbar" aria-label="Chart drawing tools">
        {(['cursor', 'horizontal', 'trend', 'zone'] as Tool[]).map((t) => (
          <button
            key={t}
            aria-pressed={tool === t}
            disabled={busy}
            onClick={() => {
              setTool(t);
              setFirst(null);
            }}
          >
            {
              {
                cursor: '↖ Move',
                horizontal: '— Horizontal',
                trend: '╱ Trendline',
                zone: '▧ Zone',
              }[t]
            }
          </button>
        ))}
        <button
          disabled={busy || !drawings.length}
          onClick={() => void onChange(drawings.slice(0, -1))}
        >
          Undo
        </button>
        <button
          disabled={busy || !drawings.length}
          onClick={() => void onChange([])}
        >
          Clear
        </button>
        <span>{busy ? 'Saving…' : `${drawings.length}/40 saved drawings`}</span>
      </fieldset>
      <output className="drawing-help">
        {tool === 'cursor'
          ? 'Choose a tool to mark the chart. Move mode keeps zoom and pan available.'
          : tool === 'horizontal'
            ? 'Click a price to place a horizontal line.'
            : 'Drag between two points, or click twice. Escape cancels.'}
      </output>
      <svg
        ref={svg}
        className={
          'drawing-overlay ' + (tool !== 'cursor' ? 'drawing-active' : '')
        }
        role="application"
        aria-label="Saved chart drawings and lesson guide"
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setFirst(null);
            setTool('cursor');
          }
        }}
        tabIndex={tool === 'cursor' ? -1 : 0}
        onPointerDown={(e) => {
          if (tool === 'cursor' || busy) return;
          const p = point(e);
          if (p) {
            svg.current?.focus({ preventScroll: true });
            e.currentTarget.setPointerCapture(e.pointerId);
            down.current = { x: e.clientX, y: e.clientY, p };
          }
        }}
        onPointerMove={(e) => {
          const p = point(e);
          if (p) {
            setHover(p);
            if (
              down.current &&
              Math.hypot(
                e.clientX - down.current.x,
                e.clientY - down.current.y,
              ) > 5
            )
              setFirst(down.current.p);
          }
        }}
        onPointerUp={(e) => {
          const p = point(e),
            start = down.current;
          down.current = null;
          if (!p || !start || busy) return;
          if (tool === 'horizontal') commit(p);
          else if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 5)
            commit(start.p, p);
          else if (first) commit(first, p);
          else setFirst(p);
        }}
        onPointerCancel={() => {
          down.current = null;
          setFirst(null);
        }}
      >
        <defs>
          <clipPath id="drawing-plot-clip">
            <rect width={frame.width} height="94%" />
          </clipPath>
        </defs>
        <g clipPath="url(#drawing-plot-clip)">
          {frame.guide !== null && (
            <g>
              <rect
                x={0}
                y={frame.guide - 5}
                width={frame.width}
                height={10}
                fill="#f4c56a"
                opacity=".12"
              />
              <line
                x1={0}
                y1={frame.guide}
                x2={frame.width}
                y2={frame.guide}
                stroke="#f4c56a"
                strokeDasharray="6 6"
              />
              <text x={10} y={frame.guide - 10} fill="#f4c56a" fontSize={11}>
                LESSON: RESISTANCE / RETEST AREA
              </text>
            </g>
          )}
          {frame.items.map((d) => (
            <g key={d.id} opacity={d.id === 'preview' ? 0.5 : 1}>
              {d.kind === 'zone' ? (
                <rect
                  x={Math.min(d.x1, d.x2)}
                  y={Math.min(d.y1, d.y2)}
                  width={Math.max(2, Math.abs(d.x2 - d.x1))}
                  height={Math.max(2, Math.abs(d.y2 - d.y1))}
                  fill="#56cddd"
                  fillOpacity={0.16}
                  stroke="#56cddd"
                  strokeWidth={1.5}
                />
              ) : (
                <line
                  x1={d.kind === 'horizontal' ? 0 : d.x1}
                  y1={d.y1}
                  x2={d.kind === 'horizontal' ? frame.width : d.x2}
                  y2={d.kind === 'horizontal' ? d.y1 : d.y2}
                  stroke="#a8ed69"
                  strokeWidth={2}
                />
              )}
            </g>
          ))}
        </g>
      </svg>
    </>
  );
}
