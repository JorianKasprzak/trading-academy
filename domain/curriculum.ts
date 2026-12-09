import { advancedLessons } from './advanced-lessons';
import { beginnerLessons } from './beginner-lessons';
import { lessonOrder } from './career';
export type CourseModule = {
  id: string;
  level: number;
  title: string;
  tag: string;
  description: string;
  reward: number;
  concepts: string[];
  example: string;
  mission: string;
  fields: string[];
  hint: string;
  chart?: 'price' | 'sma' | 'profile' | 'equity' | 'margin' | 'book' | 'candle';
  data?: number[];
  labels?: string[];
  source?: string;
};
const technical =
  'https://www.fidelity.com/learning-center/trading-investing/technical-analysis/technical-indicator-guide';
const margin =
  'https://www.cmegroup.com/education/courses/things-to-know-before-trading-cme-futures/position-and-risk-management';
const funding =
  'https://help.coinbase.com/en/coinbase/derivatives/funding-rate';
export const curriculum: CourseModule[] = [
  {
    id: 'candles',
    level: 5,
    title: 'Read a candle',
    tag: 'MARKET FOUNDATIONS',
    description: 'Separate the body, wicks and full range.',
    reward: 250,
    concepts: [
      'Each candle summarizes one interval: open, high, low and close (OHLC). Its body spans open to close; wicks extend to the high and low.',
      'A green candle closes above its open. A long wick records an excursion that did not persist until the close, but does not prove why it happened or what follows.',
    ],
    example:
      'Open 50, high 58, low 48, close 55: the body is 5 and the full range is 10. Changing the timeframe changes the candle—not the underlying trades.',
    mission:
      'Inspect the fictional candle: open $100, high $112, low $97, close $108. Enter its body size and full range.',
    fields: ['Body size ($)', 'High − low ($)'],
    hint: 'Body = absolute(close − open). Range = high − low.',
    chart: 'candle',
    data: [100, 112, 97, 108],
    source: technical,
  },
  {
    id: 'orders',
    level: 6,
    title: 'Orders & execution',
    tag: 'MARKET FOUNDATIONS',
    description: 'Distinguish market, limit and stop orders.',
    reward: 250,
    concepts: [
      'A market order requests immediate execution at available prices. A buy limit sets a maximum price; it may never fill.',
      'A stop-market activates a market order after its trigger. A stop-limit activates a limit order; it can remain unfilled during a fast move. Touching a price does not always guarantee a fill in a real queue.',
    ],
    example:
      'A buy limit at $50 can fill at $50 or lower. It cannot fill at $51. An unfilled order is not an open position.',
    mission:
      'Training engine: you place a buy limit at $101 before the next asks arrive: 104, 103, 102, 100, 99. Assume immediate full fills with no queue. Enter the first eligible tick (1–5) and fill price.',
    fields: ['First eligible tick', 'Fill price ($)'],
    hint: 'Find the first ask at or below your limit.',
    chart: 'price',
    data: [104, 103, 102, 100, 99],
  },
  {
    id: 'costs',
    level: 7,
    title: 'Spread, fees & net P&L',
    tag: 'EXECUTION COSTS',
    description: 'Track what remains after both sides of a trade.',
    reward: 250,
    concepts: [
      'The spread is the gap between bid and ask. Buying typically crosses to the ask; selling crosses to the bid. Fees are additional costs.',
      'Gross P&L is not net P&L. Include entry fees, exit fees and any borrow or funding charges that apply. Frequent trading compounds costs even if the price ends unchanged.',
    ],
    example:
      'Buy 2 units at $50, sell at $55: $10 gross. With $1 fee on each fill, net profit is $8.',
    mission:
      'Buy 10 units at the ask $100.20. Close at the bid $101.80. Each fill costs 0.1% of its notional. Round each fee to cents. Enter gross profit, total fees and net profit.',
    fields: ['Gross profit ($)', 'Total fees ($)', 'Net profit ($)'],
    hint: 'Entry notional is $1,002; exit notional is $1,018. Subtract rounded fees from gross.',
  },
  {
    id: 'reward',
    level: 8,
    title: 'Stops, targets & R',
    tag: 'RISK DISCIPLINE',
    description: 'Plan loss and reward before entering.',
    reward: 250,
    concepts: [
      'One R is your initial planned loss. A 2R target offers twice that planned loss as potential reward, before costs.',
      'A large reward-to-risk ratio does not establish an edge: the chance of reaching the target also matters. Stop placement should match the idea being tested; quantity adjusts to the distance. Stops can slip.',
    ],
    example:
      'Entry 50, stop 48, target 56: risk 2 per unit, potential reward 6, ratio 3R.',
    mission:
      'Plan a long at $200 with a stop at $195 and target at $210. Loss budget $100. Enter position size and planned reward in R.',
    fields: ['Units', 'Potential reward (R)'],
    hint: 'Units = budget / stop distance. R = target distance / stop distance.',
  },
  {
    id: 'structure',
    level: 9,
    title: 'Trend & market structure',
    tag: 'READING PRICE',
    description: 'Describe swings without predicting the future.',
    reward: 250,
    concepts: [
      'Successively higher swing highs and higher swing lows describe an uptrend over the selected window. Lower highs and lower lows describe a downtrend.',
      'Swing selection is partly interpretive and depends on timeframe. A broken swing is evidence that the previous description may no longer fit, not proof of a reversal.',
    ],
    example:
      'Lows 40, 42, 44 and highs 45, 48, 50 describe rising swings. A later low at 41 breaks that sequence.',
    mission:
      'The marked swings are 100, 110, 104, 115, 108, 118. Then price closes at 106. Enter the most recent swing low and how far below it that close is.',
    fields: ['Last swing low ($)', 'Break distance ($)'],
    hint: 'Use the low immediately before the final high.',
    chart: 'price',
    data: [100, 110, 104, 115, 108, 118, 106],
    source: technical,
  },
  {
    id: 'sma',
    level: 10,
    title: 'Simple moving averages',
    tag: 'INDICATOR LAB',
    description: 'Smooth price and understand the lag.',
    reward: 250,
    concepts: [
      'An N-period simple moving average (SMA) averages the latest N closes. The oldest close drops out as a new one arrives.',
      'Smoothing can clarify the recent direction but responds late. Crossovers can whipsaw in a range. An average describes history; it does not create a guaranteed buy or sell signal.',
    ],
    example:
      'Closes 20, 22, 24 give a 3-period SMA of 22. The next close 26 replaces 20, producing 24.',
    mission:
      'Closes are 100, 102, 104, 106, 108. Calculate the latest 3-period SMA, then update it when the next close is 102.',
    fields: ['Current SMA ($)', 'Next SMA ($)'],
    hint: 'Average the latest three closes only. Round to two decimals.',
    chart: 'sma',
    data: [100, 102, 104, 106, 108, 102],
    source: technical,
  },
  {
    id: 'ema',
    level: 11,
    title: 'Exponential moving averages',
    tag: 'INDICATOR LAB',
    description: 'Weight recent data without treating it as certainty.',
    reward: 250,
    concepts: [
      'EMA uses recursive smoothing: new EMA = alpha × close + (1 − alpha) × previous EMA. A common alpha is 2/(N+1).',
      'An EMA responds faster than a same-length SMA to recent changes. Faster response also means greater sensitivity to noise. Initialization and data history can affect the value.',
    ],
    example: 'With alpha 0.5, prior EMA 40 and close 44, the new EMA is 42.',
    mission:
      'Use N=3, so alpha=0.5. Previous EMA is $100. The next closes are $108 and $104. Calculate the EMA after each close.',
    fields: ['EMA after $108', 'EMA after $104'],
    hint: 'Carry the newly calculated EMA into the second step.',
    chart: 'price',
    data: [100, 108, 104],
    source: technical,
  },
  {
    id: 'atr',
    level: 12,
    title: 'Volatility & ATR',
    tag: 'RISK DISCIPLINE',
    description: 'Adapt size when prices move further.',
    reward: 250,
    concepts: [
      'True range is the largest of high−low, |high−previous close| and |low−previous close|. ATR smooths true ranges over a chosen window.',
      'ATR measures movement, not direction. Wider stops at the same quantity increase planned risk. A volatility-based plan typically recalculates quantity when its stop distance changes.',
    ],
    example:
      'Previous close 50, high 55, low 52: true range is max(3,5,2)=5, including the gap.',
    mission:
      'Previous close $100, high $108, low $102: find true range. For a separate trade use supplied ATR=$4 and a 2×ATR stop with an $80 budget. Enter quantity.',
    fields: ['True range ($)', 'Position quantity'],
    hint: 'The prior close matters for gaps. Stop distance in the second task is 2 × 4.',
    chart: 'price',
    data: [100, 104, 108, 102],
    source: technical,
  },
  {
    id: 'rsi',
    level: 13,
    title: 'Momentum & RSI',
    tag: 'INDICATOR LAB',
    description: 'Read momentum without assuming a reversal.',
    reward: 250,
    concepts: [
      'RSI compares smoothed average gains with smoothed average losses. With RS = average gain / average loss, RSI = 100 − 100/(1+RS).',
      'Values often called overbought or oversold can persist in strong trends. Those labels alone are not instructions to sell or buy; context and testing still matter.',
    ],
    example: 'If average gain equals average loss, RS=1 and RSI=50.',
    mission:
      'The supplied smoothed average gain is 3 and average loss is 1. Calculate RS and RSI. No price prediction is needed.',
    fields: ['Relative strength (RS)', 'RSI'],
    hint: 'First divide gains by losses, then apply the RSI formula.',
    source: technical,
  },
  {
    id: 'profile',
    level: 14,
    title: 'Volume profile',
    tag: 'READING PARTICIPATION',
    description: 'Read activity by price, rather than by time.',
    reward: 250,
    concepts: [
      'A volume profile groups traded volume into price bins over a chosen interval. The point of control (POC) is the bin with the most volume.',
      'High-volume areas indicate where more trading took place. They do not guarantee future support. Results depend on the session, bin size and available venue data. Value-area definitions are configurable.',
    ],
    example: 'Price bins $10, $11, $12 with volume 20, 60, 30 have POC $11.',
    mission:
      'Inspect this five-bin profile: $98:20, $99:40, $100:100, $101:30, $102:10 units. Enter the POC and its share of total volume as a percentage.',
    fields: ['POC price ($)', 'POC share (%)'],
    hint: 'Find the largest bar, then divide it by the total volume.',
    chart: 'profile',
    data: [20, 40, 100, 30, 10],
    labels: ['98', '99', '100', '101', '102'],
    source:
      'https://www.schwab.com/learn/story/how-volume-profile-signals-entries-and-exits',
  },
  {
    id: 'liquidity',
    level: 15,
    title: 'Liquidity & slippage',
    tag: 'EXECUTION LAB',
    description: 'See how an order consumes book depth.',
    reward: 250,
    concepts: [
      'Displayed liquidity is the quantity currently offered at each price. A market order larger than the best level can fill across several levels.',
      'The volume-weighted average fill can be worse than the best quote. Liquidity can disappear, and displayed depth does not guarantee execution under live conditions.',
    ],
    example:
      'Buy 3 units: 1 at $10 and 2 at $11. Average fill is $10.67, not $10.',
    mission:
      'The ask book has 2 units at $100, 3 at $101 and 5 at $103. Buy 4 units in this frozen-book simulation. Enter total cost and average fill.',
    fields: ['Total fill cost ($)', 'Average fill ($)'],
    hint: 'Consume the cheapest available units first. Only four units are needed.',
    chart: 'book',
    data: [2, 3, 5],
    labels: ['100', '101', '103'],
  },
  {
    id: 'shorts',
    level: 16,
    title: 'Short exposure',
    tag: 'DIRECTIONAL RISK',
    description: 'Model gains when price falls—and losses when it rises.',
    reward: 250,
    concepts: [
      'For a linear short, gross P&L = quantity × (entry − exit). This reverses the direction of a long position.',
      'Borrowed-asset shorts may require borrow availability and ongoing fees. Derivative shorts use different mechanics. A naked asset short has theoretically unbounded price risk; margin close-outs do not guarantee a capped loss.',
    ],
    example:
      'Short 2 units at $50 and cover at $45: gross gain $10. Cover at $60 instead and gross loss is $20.',
    mission:
      'In the isolated training lab, short 3 units at $200. Calculate gross P&L if covered at $180, then at $230. Include the minus sign for a loss.',
    fields: ['P&L at $180 ($)', 'P&L at $230 ($)'],
    hint: 'Use quantity × (entry − exit). Ignore fees only for this exercise.',
    chart: 'price',
    data: [200, 195, 180, 210, 230],
  },
  {
    id: 'leverage',
    level: 17,
    title: 'Leverage & exposure',
    tag: 'DERIVATIVES LAB',
    description: 'Separate margin from the size of the position.',
    reward: 250,
    concepts: [
      'Leverage is exposure relative to supporting equity or margin. A smaller margin requirement does not reduce the price risk of a fixed-size position.',
      'In a simple linear model, $1,000 margin supporting $5,000 exposure is 5× leverage. A 2% adverse price move is a $100 loss: 10% of that margin, before costs.',
    ],
    example:
      '$500 margin at 2× supports $1,000 notional. A 1% move changes gross P&L by $10.',
    mission:
      'The lab assigns $1,000 isolated margin and 5× leverage. Price falls 3% against a long. Enter exposure, gross loss as a positive amount, and loss as a percentage of margin.',
    fields: ['Exposure ($)', 'Loss ($)', 'Loss / initial margin (%)'],
    hint: 'Price-change percentage applies to exposure, not just margin.',
    chart: 'margin',
    data: [1000, 5000],
    labels: ['Margin', 'Exposure'],
    source: margin,
  },
  {
    id: 'liquidation',
    level: 18,
    title: 'Margin & liquidation',
    tag: 'DERIVATIVES LAB',
    description: 'Understand why forced closure can arrive before zero.',
    reward: 250,
    concepts: [
      'Initial margin opens a position; maintenance margin is the minimum equity required to keep it. Venues may reduce or close exposure when equity reaches a threshold.',
      'Isolated margin allocates collateral to a position; cross margin can draw on a shared balance. Real liquidation depends on mark price, maintenance tiers, fees, collateral and venue rules—not simply 1/leverage.',
    ],
    example:
      'Teaching model only: 1 unit long at $1,000, $200 collateral, fixed $50 maintenance reserve. Equity reaches the reserve after a $150 loss, at $850.',
    mission:
      'Simplified lab: 1 unit long at $1,000, initial isolated collateral $100, fixed maintenance reserve $20. Ignore all costs. Find the loss buffer and trigger price where equity equals the reserve.',
    fields: ['Loss buffer ($)', 'Model trigger price ($)'],
    hint: 'Buffer = collateral − reserve. Long trigger = entry − buffer / units.',
    chart: 'margin',
    data: [100, 20],
    labels: ['Initial collateral', 'Required reserve'],
    source:
      'https://docs.cdp.coinbase.com/coinbase-business/advanced-trade-apis/guides/perpetual',
  },
  {
    id: 'funding',
    level: 19,
    title: 'Perpetuals & funding',
    tag: 'DERIVATIVES LAB',
    description: 'Include recurring transfers in the trade result.',
    reward: 250,
    concepts: [
      'Perpetual contracts use funding transfers to help align their price with a reference market. A positive rate generally means longs pay shorts; a negative rate reverses the direction.',
      'For a simple linear contract, payment = position notional × funding rate. Actual schedules, calculation windows, caps and mark-price definitions vary. Funding is separate from trading fees and rates can change.',
    ],
    example:
      'At a positive 0.01% rate, a $10,000 long pays $1 for one funding event. This is not an annual percentage.',
    mission:
      'Assume constant $5,000 notional and positive 0.02% per event for three events. Your long earns $40 gross and pays $4 trading fees. Calculate total funding paid and net P&L.',
    fields: ['Funding paid ($)', 'Net P&L ($)'],
    hint: 'Convert 0.02% to 0.0002. Include all three events.',
    source: funding,
  },
  {
    id: 'correlation',
    level: 20,
    title: 'Correlation & portfolio risk',
    tag: 'PORTFOLIO LAB',
    description: 'Avoid counting similar bets as independent protection.',
    reward: 250,
    concepts: [
      'Different symbols can share the same risk drivers. Two highly correlated long positions may behave like one larger directional bet.',
      'Correlation changes with the time window and can rise in stress. Diversification reduces some concentration risk but cannot remove all losses. A scenario is a conditional calculation, not a forecast.',
    ],
    example:
      'Two $1,000 positions both falling 5% lose $100 together, even though there are two asset names.',
    mission:
      'An account holds $3,000 in A, $2,000 in B and $5,000 cash. Stress A by −10% and B by −15%, with cash unchanged. Enter total loss and portfolio loss percentage.',
    fields: ['Stress loss ($)', 'Portfolio loss (%)'],
    hint: 'Add each exposure times its adverse move; divide by the $10,000 portfolio.',
  },
  {
    id: 'expectancy',
    level: 21,
    title: 'Expectancy & sample size',
    tag: 'REVIEW YOUR EDGE',
    description: 'Combine win rate with average wins and losses.',
    reward: 250,
    concepts: [
      'Expectancy per trade = win probability × average win − loss probability × average loss. A high win rate alone can hide large occasional losses.',
      'Sample estimates are uncertain. Costs, changing regimes, selection bias and a few outliers can overturn a positive-looking result. A short winning streak does not establish skill.',
    ],
    example:
      '50% wins averaging 2R and 50% losses averaging 1R imply 0.5R gross expectancy under those assumptions.',
    mission:
      'In a hypothetical 20-trade journal, 8 winners average +2R and 12 losers average −1R. Enter win rate (%) and average R per trade before costs.',
    fields: ['Win rate (%)', 'Average result (R)'],
    hint: 'Sum the R outcomes, then divide by all 20 trades.',
    chart: 'equity',
    data: [100, 99, 101, 100, 99, 101, 103, 102, 104],
    source: margin,
  },
  {
    id: 'drawdown',
    level: 22,
    title: 'Drawdown & recovery',
    tag: 'SURVIVAL LAB',
    description: 'Track losses from the running equity high.',
    reward: 250,
    concepts: [
      'Drawdown compares current equity with its previous peak. Maximum drawdown is the largest peak-to-trough decline over the measured path.',
      'Percentage gains needed to recover exceed the percentage lost. A 20% loss needs a 25% gain from the smaller remaining base. Deposits and withdrawals should not be mistaken for strategy performance.',
    ],
    example:
      'Equity falling from $1,000 to $900 is a 10% drawdown. Recovering $100 on $900 needs 11.11%.',
    mission:
      'Your equity path is $10,000 → $11,000 → $8,800 → $9,900. Enter maximum drawdown (%) and the gain (%) needed from $8,800 to recover the $11,000 peak.',
    fields: ['Maximum drawdown (%)', 'Required recovery (%)'],
    hint: 'Use the peak as the loss denominator; use the trough as the recovery denominator.',
    chart: 'equity',
    data: [10000, 11000, 8800, 9900],
  },
  {
    id: 'psychology',
    level: 23,
    title: 'Journal & trading discipline',
    tag: 'BEHAVIOUR LAB',
    description: 'Judge adherence to a plan, not a single outcome.',
    reward: 250,
    concepts: [
      'A useful journal records the setup, entry, stop, size, costs, outcome and whether the plan was followed. Separate process quality from luck.',
      'Predefined pause rules can interrupt loss chasing. Increasing size after losses is an observable pattern, not a diagnosis. A disciplined no-trade decision is a valid outcome.',
    ],
    example:
      'A plan says stop after two losses. After loss two, taking a third trade breaks the plan even if that trade wins.',
    mission:
      'Your fictional plan allows at most two consecutive losses and 1% risk per trade. The first two results are −1R and −1R. A tempting next idea risks 3%. Set permitted additional trades today and the maximum planned risk percentage for the next session.',
    fields: ['Additional trades today', 'Maximum risk next session (%)'],
    hint: 'Honor the pause rule and the original risk limit. Do not increase risk to recover losses.',
  },
  {
    id: 'backtesting',
    level: 24,
    title: 'Replay, testing & bias',
    tag: 'RESEARCH LAB',
    description: 'Keep future data out of past decisions.',
    reward: 250,
    concepts: [
      'A replay or backtest must expose only information available at the decision time. Future candles, survivorship and optimized settings can exaggerate results.',
      'Keep a separate chronological evaluation period, include trading costs, and document every tested variation. A positive historical result does not guarantee future performance.',
    ],
    example:
      'Choose rules on months 1–6, freeze them, then evaluate months 7–9 without rewriting rules after seeing the result.',
    mission:
      'You have 120 chronological sessions. Reserve the last 30 as untouched evaluation data. Enter the final training-session number and first evaluation-session number (count from 1).',
    fields: ['Last training session', 'First evaluation session'],
    hint: 'The training and evaluation windows must not overlap.',
  },
  {
    id: 'news',
    level: 25,
    title: 'News, gaps & regime changes',
    tag: 'STRESS LAB',
    description: 'Stress the plan beyond an orderly market.',
    reward: 250,
    concepts: [
      'News can change volatility, liquidity and correlations together. A price can gap past a stop before the order executes.',
      'Trend and range strategies may behave differently when conditions change. Stress testing asks what the account would lose in an adverse scenario, rather than claiming to predict an announcement.',
    ],
    example:
      'A long with entry $100 and stop $98 can lose $5 per unit if the next executable price after a gap is $95.',
    mission:
      'You hold 10 units from $100 with a planned stop at $98. News gaps the first executable exit to $94. Ignore fees. Enter planned loss, actual loss and actual loss in R.',
    fields: ['Planned loss ($)', 'Actual loss ($)', 'Actual loss (R)'],
    hint: 'Compare actual loss with the initial planned dollar risk.',
    chart: 'price',
    data: [100, 101, 100, 99, 94, 95, 93],
  },
  {
    id: 'final',
    level: 26,
    title: 'Final mission: defend the account',
    tag: 'CAREER CAPSTONE',
    description: 'Combine sizing, gaps and all carrying costs.',
    reward: 250,
    concepts: [
      'The final mission combines the mechanics learned so far. Exposure, planned stop risk, execution risk, fees and funding belong in the same plan.',
      'Completing this game means completing this curriculum. It is not a license, suitability assessment or evidence of readiness for real-money trading. Continue practice and independent learning; rules and instruments can differ substantially.',
    ],
    example:
      'A robust review states the initial risk, the actual exit, every cost and whether the plan was followed. Do not explain a loss away by moving the original risk target.',
    mission:
      'Lab account $10,000; planned budget 1%; linear long entry $1,000; stop $950. Use exactly the size matching the budget. A gap exits at $940. Fees are 0.1% of each fill; funding is positive 0.01% on ENTRY notional for two events. Enter quantity, actual gross loss and total NET loss. Round each fee to cents.',
    fields: [
      'Planned quantity',
      'Gross loss after gap ($)',
      'Net loss including fees/funding ($)',
    ],
    hint: 'First size using the planned $50 stop distance. Then use the actual $60 exit distance. Add both fees and both funding events.',
    chart: 'price',
    data: [1000, 1020, 1010, 990, 940],
    source: funding,
  },
];

curriculum.push(
  ...advancedLessons.map((lesson) => ({
    ...lesson,
    level: 0,
    description: lesson.concepts[0],
    tag: 'ADVANCED PRACTICE',
    reward: 0,
  })),
);
for (const lesson of curriculum) {
  lesson.level = lessonOrder.indexOf(lesson.id) + 2;
  lesson.reward = 0;
}
curriculum.sort((a, b) => a.level - b.level);

for (const chapter of curriculum) {
  const copy = beginnerLessons[chapter.id];
  if (copy)
    Object.assign(chapter, copy, {
      description: copy.concepts[0],
      tag: 'STEP BY STEP',
    });
}
