import { useEffect, useRef } from 'react';
import {
  CandlestickSeries,
  ColorType,
  createChart,
  LineStyle,
  type IChartApi,
  type IPriceLine,
  type ISeriesApi,
  type Time,
  type UTCTimestamp,
} from 'lightweight-charts';

type Bar = { time: number; open: number; high: number; low: number; close: number };

type Line = { cents?: number; color: string; title: string };

export function CandleChart({
  candles,
  lines,
  onPriceClick,
  height = 380,
}: {
  candles: Bar[];
  lines: Line[];
  onPriceClick?: (cents: number) => void;
  height?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const priceLines = useRef<IPriceLine[]>([]);
  const clickRef = useRef(onPriceClick);
  clickRef.current = onPriceClick;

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
      rightPriceScale: { borderColor: '#3e4334' },
      timeScale: {
        borderColor: '#3e4334',
        timeVisible: false,
        secondsVisible: false,
        tickMarkFormatter: (time: Time) => `b${String(time)}`,
      },
      localization: {
        timeFormatter: (time: Time) => `Bar ${String(time)}`,
      },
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
    chart.subscribeClick((param) => {
      const y = param.point?.y;
      if (y == null || !clickRef.current) return;
      const price = series.coordinateToPrice(y);
      if (price == null) return;
      clickRef.current(Math.round(Number(price) * 100));
    });
    chartRef.current = chart;
    seriesRef.current = series;
    return () => {
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
    };
  }, []);

  useEffect(() => {
    const series = seriesRef.current;
    if (!series || !chartRef.current) return;
    series.setData(
      candles.map((candle) => ({
        time: candle.time as UTCTimestamp,
        open: candle.open / 100,
        high: candle.high / 100,
        low: candle.low / 100,
        close: candle.close / 100,
      })),
    );
    chartRef.current.timeScale().fitContent();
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
          lineWidth: 1,
          lineStyle: LineStyle.Dashed,
          title: line.title,
          axisLabelVisible: true,
        }),
      ];
    });
  }, [lines, candles]);

  return <div className="chart" style={{ height }} ref={ref} />;
}
