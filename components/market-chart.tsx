'use client';
import { breakoutGuide } from '../domain/scenario-v3';
import DrawingLayer from './drawing-layer';
import type { ChartDrawing } from '../domain/drawings';
import { useEffect, useRef } from 'react';
import {
  createChart,
  CandlestickSeries,
  HistogramSeries,
  ColorType,
  createSeriesMarkers,
  type IChartApi,
  type ISeriesApi,
  type UTCTimestamp,
} from 'lightweight-charts';
import type { Candle } from '../domain/market';
import { START_TIME } from '../domain/market';
import type { Player } from '../domain/trading';
export default function MarketChart({
  candles,
  player,
  timeframe,
  onDrawingsChange,
  busy = false,
}: {
  candles: Candle[];
  player: Player | null;
  timeframe: number;
  onDrawingsChange?: (drawings: ChartDrawing[]) => Promise<void>;
  busy?: boolean;
}) {
  const host = useRef<HTMLDivElement>(null);
  const stageTick = player?.marketStages?.at(-1)?.tick;
  const refs = useRef<{
    chart: IChartApi;
    series: ISeriesApi<'Candlestick'>;
    volume: ISeriesApi<'Histogram'>;
  } | null>(null);
  useEffect(() => {
    if (!host.current) return;
    const chart = createChart(host.current, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: '#0d1219' },
        textColor: '#8291a6',
        fontFamily: 'Consolas, monospace',
        fontSize: 12,
      },
      grid: {
        vertLines: { color: '#18212c' },
        horzLines: { color: '#18212c' },
      },
      rightPriceScale: {
        borderColor: '#263140',
        scaleMargins: { top: 0.1, bottom: 0.24 },
      },
      timeScale: {
        borderColor: '#263140',
        timeVisible: true,
        secondsVisible: false,
      },
      crosshair: { mode: 0 },
    });
    const series = chart.addSeries(CandlestickSeries, {
      upColor: '#a8ed69',
      downColor: '#ed7187',
      borderVisible: false,
      wickUpColor: '#a8ed69',
      wickDownColor: '#ed7187',
    });
    const volume = chart.addSeries(HistogramSeries, {
      priceFormat: { type: 'volume' },
      priceScaleId: '',
    });
    volume
      .priceScale()
      .applyOptions({ scaleMargins: { top: 0.83, bottom: 0 } });
    refs.current = { chart, series, volume };
    return () => {
      chart.remove();
      refs.current = null;
    };
  }, []);
  useEffect(() => {
    const r = refs.current;
    if (!r) return;
    r.series.setData(
      candles.map((c) => ({ ...c, time: c.time as UTCTimestamp })),
    );
    r.volume.setData(
      candles.map((c) => ({
        time: c.time as UTCTimestamp,
        value: c.volume,
        color: c.close >= c.open ? '#a8ed69aa' : '#ed7187aa',
      })),
    );
  }, [candles]);
  useEffect(() => {
    refs.current?.chart
      .timeScale()
      .setVisibleLogicalRange({
        from: Math.max(0, candles.length - 60),
        to: candles.length + 3,
      });
    // Reset framing only when the timeframe or lesson changes; preserve manual pan/zoom otherwise.
  }, [timeframe, candles.length, stageTick]);
  useEffect(() => {
    const r = refs.current;
    if (!r) return;
    const candleTime = (tick: number) =>
      (START_TIME +
        Math.floor(tick / (6 * timeframe)) *
          6 *
          timeframe *
          10) as UTCTimestamp;
    const markers: Parameters<typeof createSeriesMarkers<UTCTimestamp>>[1] = [];
    for (const trade of [...(player?.trades || [])].reverse()) {
      markers.push(
        {
          time: candleTime(trade.tick),
          position: 'belowBar',
          color: '#a8ed69',
          shape: 'arrowUp',
          text: trade.side === 'short' ? 'SHORT' : 'BUY',
        },
        {
          time: candleTime(trade.exitTick),
          position: 'aboveBar',
          color: '#d9dfe8',
          shape: 'arrowDown',
          text:
            trade.exitReason === 'stop_loss'
              ? 'STOPLOSS'
              : trade.exitReason === 'take_profit'
                ? 'TAKE PROFIT'
                : 'CLOSE',
        },
      );
    }
    if (player?.position)
      markers.push({
        time: candleTime(player.position.tick),
        position: 'belowBar',
        color: '#a8ed69',
        shape: 'arrowUp',
        text: player.position.side === 'short' ? 'SHORT' : 'BUY',
      });
    const primitive = createSeriesMarkers(
      r.series,
      markers
        .filter((m) => m.time >= (candles[0]?.time || 0))
        .sort((a, b) => Number(a.time) - Number(b.time)),
    );
    const line = player?.position
      ? r.series.createPriceLine({
          price: player.position.entry / 100,
          color: '#a8ed69',
          lineStyle: 2,
          lineWidth: 1,
          title: 'ENTRY',
          axisLabelVisible: true,
        })
      : null;
    const protectionLines = player?.position
      ? [
          ...(player.position.stopLoss
            ? [
                r.series.createPriceLine({
                  price: player.position.stopLoss / 100,
                  color: '#ed7187',
                  lineStyle: 2,
                  lineWidth: 2,
                  title: 'STOPLOSS',
                  axisLabelVisible: true,
                }),
              ]
            : []),
          ...(player.position.takeProfit
            ? [
                r.series.createPriceLine({
                  price: player.position.takeProfit / 100,
                  color: '#56cddd',
                  lineStyle: 2,
                  lineWidth: 2,
                  title: 'TAKE PROFIT',
                  axisLabelVisible: true,
                }),
              ]
            : []),
        ]
      : [];
    return () => {
      if (refs.current === r) {
        primitive.detach();
        if (line) r.series.removePriceLine(line);
        protectionLines.forEach((l) => r.series.removePriceLine(l));
      }
    };
  }, [player?.position, player?.trades, timeframe, candles]);
  const stage = player?.marketStages?.at(-1);
  return (
    <div className={onDrawingsChange ? 'chart-workspace' : 'chart-preview'}>
      <div
        ref={host}
        className="chart"
        aria-label="Interactive BTC/USD candlestick chart. Scroll to zoom and drag to pan."
      />
      {onDrawingsChange && player && (
        <DrawingLayer
          api={refs}
          candles={candles}
          timeframe={timeframe}
          drawings={player.drawings || []}
          onChange={onDrawingsChange}
          busy={busy}
          guide={
            stage
              ? breakoutGuide(
                  stage,
                  Math.round(
                    ((candles.at(-1)?.time || START_TIME) - START_TIME) / 10,
                  ),
                )
              : undefined
          }
        />
      )}
    </div>
  );
}
