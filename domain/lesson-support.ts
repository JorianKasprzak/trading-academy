export const lessonTables: Record<
  string,
  { headers: string[]; rows: string[][] }
> = {
  open_interest: {
    headers: ['Snapshot', 'Price', 'Open contracts', 'What is known'],
    rows: [
      ['A', '$100', '1,000', 'Starting snapshot'],
      [
        'B',
        '$105',
        '1,200',
        'More contracts remain open; direction is not guaranteed',
      ],
    ],
  },
  crowding: {
    headers: ['Input', 'Example', 'Limit'],
    rows: [
      [
        'Open interest',
        '+20% in contracts',
        'Does not reveal everyone’s leverage',
      ],
      [
        'Funding',
        '+0.03% per interval',
        'Longs pay in this example; rate can change',
      ],
      ['Price', '+5%', 'Trend can continue or reverse'],
      [
        'Conclusion',
        'Review several scenarios',
        'No automatic buy, sell or overleverage score',
      ],
    ],
  },
  divergence: {
    headers: [
      'Pattern',
      'Price swing 1 → 2',
      'RSI swing 1 → 2',
      'Common interpretation',
    ],
    rows: [
      [
        'Regular bullish',
        'Low: 100 → 95',
        'Low: 25 → 35',
        'Possible weakening of a decline',
      ],
      [
        'Regular bearish',
        'High: 100 → 105',
        'High: 75 → 65',
        'Possible weakening of a rise',
      ],
    ],
  },
  hidden_divergence: {
    headers: [
      'Pattern',
      'Price swing 1 → 2',
      'RSI swing 1 → 2',
      'Context to check',
    ],
    rows: [
      [
        'Hidden bullish',
        'Low: 100 → 105',
        'Low: 40 → 30',
        'Defined upward trend',
      ],
      [
        'Hidden bearish',
        'High: 100 → 95',
        'High: 60 → 70',
        'Defined downward trend',
      ],
    ],
  },
  vwap: {
    headers: ['Price', 'Volume', 'Price × volume'],
    rows: [
      ['$100', '1', '$100'],
      ['$104', '3', '$312'],
      ['VWAP', '$412 ÷ 4', '$103'],
    ],
  },
  anchored_vwap: {
    headers: ['After chosen anchor', 'Volume', 'Value'],
    rows: [
      ['$100', '2', '$200'],
      ['$110', '2', '$220'],
      ['Anchored VWAP', '4 total', '$420 ÷ 4 = $105'],
    ],
  },
  margin_modes: {
    headers: ['Mode', 'Collateral in this example', 'Main lesson'],
    rows: [
      ['Isolated', '$100 assigned', 'Separate position collateral'],
      [
        'Cross',
        '$1,000 eligible shared pool',
        'Other positions and shared balance may be affected',
      ],
    ],
  },
  sweeps: {
    headers: ['Step', 'Price', 'Observation'],
    rows: [
      ['Old low', '$100', 'Visible reference'],
      ['Excursion', '$98', 'Price crosses below'],
      ['Close', '$101', 'Price reclaims the old low; future remains uncertain'],
    ],
  },
  ict: {
    headers: ['Candle', 'Relevant price', 'Area'],
    rows: [
      ['First candle', 'High $100', 'Lower boundary'],
      ['Third candle', 'Low $103', 'Upper boundary'],
      ['Gap', '$100–103', 'Width $3; midpoint $101.50'],
    ],
  },
  squeezes: {
    headers: [
      'Position being squeezed',
      'Adverse price move',
      'Forced closing action',
    ],
    rows: [
      ['Short', 'Up', 'Buy back'],
      ['Long', 'Down', 'Sell'],
    ],
  },
};
export const lessonSources: Record<string, string> = {
  margin_modes:
    'https://www.bybit.com/en/help-center/article/Margin-Calculations-Under-Different-Margin-Modes',
  open_interest: 'https://www.cmegroup.com/education/lessons/open-interest',
  crowding: 'https://www.cmegroup.com/education/lessons/open-interest',
  vwap: 'https://www.tradingview.com/support/solutions/43000502018-volume-weighted-average-price-vwap/',
  anchored_vwap:
    'https://www.tradingview.com/support/solutions/43000669764-anchored-vwap-drawing-tool/',
  divergence:
    'https://www.fidelity.com/learning-center/trading-investing/technical-analysis/technical-indicator-guide/RSI',
  daily_risk:
    'https://www.cmegroup.com/education/courses/trade-and-risk-management/the-2-percent-rule',
};
export function riskReminder(id: string) {
  if (
    [
      'liquidation',
      'leverage',
      'margin_modes',
      'squeezes',
      'open_interest',
      'crowding',
      'funding',
    ].includes(id)
  )
    return 'Leverage and market metrics do not set your loss budget. Check full trade value, collateral, stop distance and costs. A liquidation level is not your risk plan.';
  if (['volume', 'sweeps', 'smc', 'ict', 'news'].includes(id))
    return 'A breakout, sweep or gap can fail. Decide where your idea is wrong before entry. If that stop is farther away, reduce the amount instead of increasing your dollar risk.';
  if (
    [
      'rsi',
      'divergence',
      'hidden_divergence',
      'sma',
      'ema',
      'vwap',
      'anchored_vwap',
    ].includes(id)
  )
    return 'An indicator is extra information, not permission to risk more. Write the failure condition and keep the same loss budget when adding another signal.';
  if (
    [
      'correlation',
      'drawdown',
      'daily_risk',
      'psychology',
      'trade_management',
      'advanced_plan',
    ].includes(id)
  )
    return 'Check the whole account and the remaining daily loss budget. Do not widen a losing stop or increase size to win money back. Skipping the next trade can be the correct decision.';
  return 'Before entering: where is your idea wrong, how much could you lose including costs, and does that fit your account and daily budget? A stop can fill worse during a jump.';
}
