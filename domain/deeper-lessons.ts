import { advancedLessons } from './advanced-lessons';
export const deeperLessons: Record<string, string[]> = {
  zones: [
    'Support and resistance are areas identified from earlier price reactions. Multiple reactions can make an area useful to watch, but do not guarantee another bounce. Different chart timeframes can show different areas.',
    'After a breakout, old resistance may act as support, or old support as resistance. Traders call this a role reversal. A close beyond the area and the reaction on a retest provide context; they are not proof of the next move.',
  ],
  volume: [
    'Volume measures traded quantity. Every completed trade has both a buyer and a seller, so a high bar does not literally mean there were more buyers than sellers. Compare the same market, source, and candle duration.',
    'Some traders look for higher relative volume on a breakout, lower volume on a retest, and a renewed price reaction. These are rules to test, not guarantees. A return inside the old range can invalidate the breakout idea.',
  ],
  risk: [
    'Planned dollar risk = account value \u00d7 chosen risk percentage. Before costs, BTC amount = dollar risk \u00f7 distance between entry and stop. Full trade value = BTC amount \u00d7 entry price. A 1% budget is a common guideline, not a required or automatically safe setting.',
    'Money set aside, called margin, is approximately full trade value \u00f7 leverage. For the same BTC amount and stop distance, changing leverage does not change the price loss at the stop.',
    'With $10,000, a 1% budget and a stop 2% away imply about a $5,000 trade before costs. At 10\u00d7, about $500 is set aside. Using the full $10,000 as margin at 10\u00d7 instead creates a $100,000 trade: a 2% adverse move loses about $2,000, or 20% of the account, before costs.',
    'The risk buttons include estimated entry and exit fees and the simulated execution spread. A stop triggers a market exit; a jump beyond the stop can still make the actual loss larger.',
  ],
  shorts: [
    'For a linear short, price profit = quantity \u00d7 (entry price \u2212 exit price). Subtract trading costs to find the net result. Borrowing coins to short and using a derivative have different terms.',
    'A rising market can force shorts to close by buying back. That buying can strengthen the rise, called a short squeeze. This game uses isolated margin for shorts; real platforms can apply different rules.',
  ],
  liquidation: [
    'Liquidation is forced closure when the remaining margin no longer meets the maintenance requirement. It is different from your chosen stop-loss and can happen before all margin is lost.',
    'The terminal uses a simplified maintenance threshold of 5% of the original trade value. The separate lesson calculation states its own example threshold. Actual platforms vary in maintenance tiers, reference prices, fees, and liquidation rules.',
  ],
  leverage: [
    'Exposure is the full trade value; margin is the money reserved. Increasing leverage with unchanged exposure reduces required margin. Increasing leverage while using all available margin increases exposure.',
    'A 1% move on a $5,000 position is $50 before costs whether you reserve $5,000, $2,500, or $1,000. What changes is the loss relative to the reserved money and the distance to liquidation.',
  ],
  funding: [
    'Perpetual contracts do not have a fixed expiry. Funding payments help keep the contract price near the underlying market. The sign of the rate determines which side pays, and it can change.',
    'Payment = trade value at the payment time \u00d7 funding rate. Frequency and calculation vary by platform. The exercise keeps value constant. The game terminal does not yet debit ongoing funding.',
  ],
  candles: [
    'OHLC means open, high, low, and close. Candle body size is the absolute difference between open and close. Total range is high minus low.',
    'A five-minute candle contains more time than a one-minute candle. Their shapes differ even though they describe the same underlying price path. Use several candles and surrounding price areas for context.',
  ],
  orders: [
    'Market orders prioritize execution rather than a fixed price. A buy limit sets a maximum price; a sell limit sets a minimum. An unfilled limit order is not an open position.',
    'A stop-market triggers a market order. A stop-limit triggers a limit order and can remain unfilled. In this game both stop-loss and take-profit are price-triggered market exits. Limit queues are not simulated.',
  ],
  costs: [
    'Spread is the gap between immediately available buy and sell prices. Commission is an additional execution fee. Slippage is a further difference from the expected fill, for example because liquidity is limited.',
    'The exercise uses its stated 0.1% fee. The terminal charges 0.05% per fill and applies a 0.02% adverse execution adjustment per side. Compare strategies after all costs.',
  ],
  reward: [
    'R is the original planned dollar loss. A result in R is the money result divided by that original risk. A worse-than-planned exit can lose more than 1R.',
    'A distant target can offer a higher potential reward while being reached less often. Consider reward-to-risk together with win rate, costs, execution, and a meaningful series of trades.',
  ],
  structure: [
    'A swing high or low is a local turning point. Define how you identify it in advance; different timeframes or rules produce different swings.',
    'Breaking a prior low may weaken an upward pattern. It does not by itself prove a new downtrend. A retest and subsequent highs and lows help you reassess.',
  ],
  sma: [
    'SMA = sum of the latest N closing prices \u00f7 N. Each new close replaces the oldest one in the window. Shorter windows react faster; longer windows smooth more.',
    'Because it uses past prices, an SMA lags. Sideways markets can repeatedly cross the average and generate misleading signals.',
  ],
  ema: [
    'New EMA = alpha \u00d7 new price + (1 \u2212 alpha) \u00d7 previous EMA. A common alpha is 2 \u00f7 (N + 1). With N = 3, alpha is 0.5, as in the exercise.',
    'An EMA needs an initial value. Different starting methods can temporarily give different results. Faster response does not eliminate lag or predict the next price.',
  ],
  atr: [
    'True range is the greatest of high \u2212 low, absolute high \u2212 previous close, and absolute low \u2212 previous close. This includes gaps between candles. ATR averages true range.',
    'A stop at 2 \u00d7 ATR is one possible strategy rule, not a universally safe distance. For a fixed dollar risk, a wider stop requires less quantity. First decide where your trade idea fails.',
  ],
  rsi: [
    'RS = average upward change \u00f7 average downward change. RSI = 100 \u2212 100 \u00f7 (1 + RS). Real indicators smooth these averages over a period; the exercise supplies them.',
    'Overbought and oversold do not mean a reversal is required. RSI can remain high or low for a long time during a strong trend.',
  ],
  profile: [
    'Volume profile groups activity into price bins over a selected period. The point of control, or POC, is the bin with the most volume. Period selection and bin width affect the result.',
    'Past traded volume does not prove that unused orders are still waiting there. A volume profile is not an order book.',
  ],
  liquidity: [
    'An order book lists visible limit orders at each price. A market order can consume several price levels. Its average fill price weights each part by quantity.',
    'The book can change during execution. The exercise freezes it for calculation. The terminal uses a simple execution spread rather than a full order book.',
  ],
  correlation: [
    'Correlation describes how two series move together. It can change, especially during market stress. Different coin names do not guarantee independent risks.',
    'A stress test applies a chosen adverse move to positions together. It is not a forecast; it helps assess whether combined exposure fits your plan.',
  ],
  expectancy: [
    'Expected average result = win probability \u00d7 average win \u2212 loss probability \u00d7 average loss, after costs. In the exercise, 0.4 \u00d7 2R \u2212 0.6 \u00d7 1R = 0.2R before costs.',
    'Past outcomes estimate future performance imperfectly. Small samples and changing market conditions can distort the estimate. Test new data and include losing periods.',
  ],
  drawdown: [
    'Drawdown is measured from an earlier peak, not just the starting balance. Maximum drawdown is the largest peak-to-trough decline in the period examined.',
    'After losing a fraction d, the gain needed to recover is d \u00f7 (1 \u2212 d). After a 20% loss, 0.20 \u00f7 0.80 = 25%.',
  ],
  psychology: [
    'A journal can record entry reason, stop, size, result, and deviations from the plan. A well-executed trade can lose; a poor decision can win by chance.',
    'Separate the quality of the process from the outcome. Set pause rules and risk limits in advance so recent wins or losses do not keep changing them.',
  ],
  backtesting: [
    'Look-ahead bias means using future information to make a past decision. Overfitting means tuning rules so closely to one dataset that they mainly follow its noise.',
    'Separate development and evaluation periods. Include fees, worse execution, and different market conditions. An attractive backtest does not prove future live performance.',
  ],
  news: [
    'News can increase volatility and spread while reducing liquidity. A price-triggered order may then fill away from its trigger price.',
    'Assess a worse exit than the planned stop. Position size, shared news exposure, and choosing not to trade are all parts of risk management.',
  ],
  final: [
    'A complete plan states when to trade and when to wait, the entry reason, invalidation point, size, exit rules, and review process. Rules should be testable rather than rewritten to fit each outcome.',
    'The final exercise combines price loss with costs and funding under its stated assumptions. The terminal has its own simulated execution rules. Course completion is not a guarantee of profit or readiness for real money.',
  ],
};

deeperLessons.first = [
  'The BTC amount is how much Bitcoin you hold. 0.01 BTC means one hundredth of a whole Bitcoin. Its dollar value changes with the market price.',
  'An open trade has an unrealized result: it can still change. Closing makes the result realized. The game charges a fee and a small execution adjustment on each fill, so an unchanged price still produces a small loss.',
];

for (const lesson of advancedLessons) deeperLessons[lesson.id] = lesson.deep;

deeperLessons.zones.push(
  'A brief move through an old high or low followed by a reclaim is often called a liquidity sweep. That label does not prove manipulation. A later lesson compares sweeps with breakouts that keep going.',
);
deeperLessons.sma.push(
  'Example rule to test: identify rising swing lows, wait for a pullback near the average, and require your chosen price confirmation. Put the stop where the structure idea fails and size to a fixed loss budget. Skip a sideways market if the strategy requires a trend.',
);
deeperLessons.rsi.push(
  'Regular bullish divergence pairs a lower price low with a higher RSI low; bearish pairs a higher high with a lower RSI high. The advanced lessons compare these with hidden continuation patterns and show why none is a standalone entry.',
);
