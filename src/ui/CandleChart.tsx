import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CandlestickSeries,
  ColorType,
  createChart,
  HistogramSeries,
  LineStyle,
  type IChartApi,
  type IPriceLine,
  type ISeriesApi,
  type Time,
  type UTCTimestamp,
} from 'lightweight-charts';
import type { Drawing, DrawingPoint } from '../engine/session';

export type ChartTool = 'cursor' | 'horizontal' | 'trend';

export type ChartLine = {
  id?: string;
  cents?: number;
  color: string;
  title: string;
  draggable?: boolean;
};

type Bar = { time: number; open: number; high: number; low: number; close: number; volume?: number };

export function CandleChart({
  candles,
  lines,
  drawings = [],
  draft,
  tool = 'cursor',
  onPriceClick,
  onLineChange,
  onDrawPoint,
  height = 420,
}: {
  candles: Bar[];
  lines: ChartLine[];
  drawings?: Drawing[];
  draft?: DrawingPoint | null;
  tool?: ChartTool;
  onPriceClick?: (cents: number) => void;
  onLineChange?: (id: string, cents: number) => void;
  onDrawPoint?: (point: DrawingPoint) => void;
  height?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const volumeRef = useRef<ISeriesApi<'Histogram'> | null>(null);
  const priceLines = useRef<IPriceLine[]>([]);
  const linesRef = useRef(lines);
  const toolRef = useRef(tool);
  const clickRef = useRef(onPriceClick);
  const lineRef = useRef(onLineChange);
  const dragRef = useRef<string | null>(null);
  const [frame, setFrame] = useState(0);
  const [hover, setHover] = useState<DrawingPoint | null>(null);
  linesRef.current = lines;
  toolRef.current = tool;
  clickRef.current = onPriceClick;
  lineRef.current = onLineChange;

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const chart = createChart(node, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: '#171910' },
        textColor: '#d9d0bc',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
      },
      grid: {
        vertLines: { color: '#2c3024' },
        horzLines: { color: '#2c3024' },
      },
      rightPriceScale: { borderColor: '#3e4334', scaleMargins: { top: 0.08, bottom: 0.22 } },
      timeScale: {
        borderColor: '#3e4334',
        timeVisible: false,
        secondsVisible: false,
        tickMarkFormatter: (time: Time) => `b${String(time)}`,
      },
      localization: { timeFormatter: (time: Time) => `Bar ${String(time)}` },
      crosshair: {
        vertLine: { color: '#e2a12266', labelBackgroundColor: '#3a3118' },
        horzLine: { color: '#e2a12266', labelBackgroundColor: '#3a3118' },
      },
    });
    const series = chart.addSeries(CandlestickSeries, {
      upColor: '#8fbf7f',
      downColor: '#d4775b',
      borderVisible: false,
      wickUpColor: '#8fbf7f',
      wickDownColor: '#d4775b',
    });
    const volume = chart.addSeries(HistogramSeries, {
      priceFormat: { type: 'volume' },
      priceScaleId: '',
    });
    volume.priceScale().applyOptions({ scaleMargins: { top: 0.84, bottom: 0 } });
    chart.subscribeClick((param) => {
      if (toolRef.current !== 'cursor' || dragRef.current) return;
      const y = param.point?.y;
      if (y == null || !clickRef.current) return;
      const price = series.coordinateToPrice(y);
      if (price == null) return;
      clickRef.current(Math.round(Number(price) * 100));
    });
    const bump = () => setFrame((value) => value + 1);
    chart.timeScale().subscribeVisibleLogicalRangeChange(bump);
    const onDown = (event: PointerEvent) => {
      if (toolRef.current !== 'cursor' || event.button !== 0) return;
      const y = event.clientY - node.getBoundingClientRect().top;
      const hit = linesRef.current.find((line) => {
        if (!line.draggable || line.cents == null || !line.id) return false;
        const coordinate = series.priceToCoordinate(line.cents / 100);
        return coordinate != null && Math.abs(coordinate - y) <= 12;
      });
      if (!hit?.id) return;
      event.preventDefault();
      event.stopPropagation();
      dragRef.current = hit.id;
      node.setPointerCapture(event.pointerId);
    };
    const onMove = (event: PointerEvent) => {
      if (!dragRef.current) return;
      const y = event.clientY - node.getBoundingClientRect().top;
      const price = series.coordinateToPrice(y);
      if (price == null) return;
      lineRef.current?.(dragRef.current, Math.max(1, Math.round(Number(price) * 100)));
    };
    const onUp = (event: PointerEvent) => {
      if (!dragRef.current) return;
      dragRef.current = null;
      if (node.hasPointerCapture(event.pointerId)) node.releasePointerCapture(event.pointerId);
    };
    node.addEventListener('pointerdown', onDown, true);
    node.addEventListener('pointermove', onMove);
    node.addEventListener('pointerup', onUp);
    chartRef.current = chart;
    seriesRef.current = series;
    volumeRef.current = volume;
    return () => {
      chart.timeScale().unsubscribeVisibleLogicalRangeChange(bump);
      node.removeEventListener('pointerdown', onDown, true);
      node.removeEventListener('pointermove', onMove);
      node.removeEventListener('pointerup', onUp);
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
      volumeRef.current = null;
    };
  }, []);

  useEffect(() => {
    const series = seriesRef.current;
    const volume = volumeRef.current;
    if (!series || !chartRef.current || !volume) return;
    series.setData(
      candles.map((candle) => ({
        time: candle.time as UTCTimestamp,
        open: candle.open / 100,
        high: candle.high / 100,
        low: candle.low / 100,
        close: candle.close / 100,
      })),
    );
    volume.setData(
      candles.map((candle) => ({
        time: candle.time as UTCTimestamp,
        value: candle.volume ?? 0,
        color: candle.close >= candle.open ? '#8fbf7f66' : '#d4775b66',
      })),
    );
    chartRef.current.timeScale().fitContent();
    setFrame((value) => value + 1);
  }, [candles]);

  useEffect(() => {
    const series = seriesRef.current;
    if (!series) return;
    for (const line of priceLines.current) series.removePriceLine(line);
    priceLines.current = lines.flatMap((line) => {
      if (line.cents === undefined) return [];
      return [
        series.createPriceLine({
          price: line.cents / 100,
          color: line.color,
          lineWidth: line.draggable ? 2 : 1,
          lineStyle: LineStyle.Dashed,
          title: line.title,
          axisLabelVisible: true,
        }),
      ];
    });
  }, [lines, candles]);

  const shapes = useMemo(() => {
    const chart = chartRef.current;
    const series = seriesRef.current;
    const node = ref.current;
    if (!chart || !series || !node) return [];
    const width = node.clientWidth;
    const project = (point: DrawingPoint) => {
      const x = chart.timeScale().timeToCoordinate(point.time as UTCTimestamp);
      const y = series.priceToCoordinate(point.price / 100);
      if (x == null || y == null) return null;
      return { x, y };
    };
    const items = drawings.flatMap((drawing) => {
      if (drawing.kind === 'horizontal') {
        const y = series.priceToCoordinate(drawing.a.price / 100);
        if (y == null) return [];
        return [{ id: drawing.id, x1: 0, y1: y, x2: width, y2: y }];
      }
      if (!drawing.b) return [];
      const a = project(drawing.a);
      const b = project(drawing.b);
      if (!a || !b) return [];
      return [{ id: drawing.id, x1: a.x, y1: a.y, x2: b.x, y2: b.y }];
    });
    if (draft && hover && tool === 'trend') {
      const a = project(draft);
      const b = project(hover);
      if (a && b) items.push({ id: 'draft', x1: a.x, y1: a.y, x2: b.x, y2: b.y });
    }
    return items;
    // frame retriggers projection after pan and data loads
  }, [drawings, draft, hover, tool, frame, candles]);

  const toPoint = (event: React.PointerEvent): DrawingPoint | null => {
    const node = ref.current;
    const series = seriesRef.current;
    const chart = chartRef.current;
    if (!node || !series || !chart) return null;
    const rect = node.getBoundingClientRect();
    const price = series.coordinateToPrice(event.clientY - rect.top);
    const time = chart.timeScale().coordinateToTime(event.clientX - rect.left);
    if (price == null || time == null) return null;
    return { time: Number(time), price: Math.max(1, Math.round(Number(price) * 100)) };
  };

  return (
    <div className="chart" style={{ height }} ref={ref}>
      <svg
        className="draw-layer"
        style={{ pointerEvents: tool === 'cursor' ? 'none' : 'auto' }}
        aria-hidden={tool === 'cursor'}
        onPointerDown={(event) => {
          if (tool === 'cursor') return;
          const point = toPoint(event);
          if (!point) return;
          event.preventDefault();
          event.stopPropagation();
          onDrawPoint?.(point);
        }}
        onPointerMove={(event) => {
          if (tool !== 'trend') return;
          setHover(toPoint(event));
        }}
      >
        {shapes.map((shape) => (
          <line
            key={shape.id}
            x1={shape.x1}
            y1={shape.y1}
            x2={shape.x2}
            y2={shape.y2}
            stroke={shape.id === 'draft' ? '#e2a122aa' : '#d9d0bc'}
            strokeWidth={1.5}
            strokeDasharray={shape.id === 'draft' ? '4 3' : undefined}
          />
        ))}
      </svg>
    </div>
  );
}
