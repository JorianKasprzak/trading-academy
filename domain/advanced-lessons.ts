export const advancedLessons = [
  {
    id: 'margin_modes',
    title: 'Cross or isolated: which money is exposed?',
    concepts: [
      'Isolated sets money aside for one trade. Cross can use eligible shared account collateral to support several positions.',
      'Cross can delay one liquidation while putting more of the shared balance at risk. It is not the same as choosing a smaller loss.',
    ],
    example:
      'With $1,000 eligible collateral and $100 assigned to one isolated trade, cross may expose much more than that $100. Rules vary by platform.',
    practice: [
      'Compare the collateral pools.',
      'Keep a planned stop separate from liquidation.',
      'Use isolated practice trades in this terminal; cross is a comparison exercise.',
    ],
    mission:
      'In this simplified comparison, isolated collateral is $100 and eligible cross collateral is $1,000. How much is in each pool? Ignore fees and other positions.',
    fields: ['Isolated pool ($)', 'Shared cross pool ($)'],
    answer: [100, 1000],
    hint: 'Read the two collateral amounts. These are pools, not promised maximum execution losses.',
    deep: [
      'Cross margin can offset gains and losses across eligible positions. Collateral haircuts, asset eligibility, auto-add margin and fees vary by venue. Do not assume the entire wallet or only the displayed initial margin is always the risk pool.',
      'The terminal keeps its isolated teaching model. Changing the lesson does not enable cross margin. Before using a real platform, verify its collateral and liquidation rules.',
    ],
  },
  {
    id: 'sweeps',
    title: 'When price briefly crosses a previous high or low',
    concepts: [
      'A liquidity sweep is a brief move past a visible high or low followed by a move back inside.',
      'Orders may cluster near obvious levels, but a candle cannot prove who traded or why. A move beyond a level may also continue.',
    ],
    example:
      'A low is $100. Price touches $98, then closes back at $101. That is a reclaim to investigate, not an automatic buy.',
    practice: [
      'Mark a previous high or low.',
      'Wait to see whether price reclaims it or continues.',
      'Place the invalidation beyond your setup and size from the loss budget.',
    ],
    mission:
      'The old low is $100. Price reaches $98 and closes at $101. How far below the low did it move? How far above did it close?',
    fields: ['Distance below ($)', 'Close above old low ($)'],
    answer: [2, 1],
    hint: '100 \u2212 98; then 101 \u2212 100.',
    deep: [
      'A sweep describes observed price behavior. Claims that institutions deliberately hunted your exact stop cannot be verified from candles alone. Define whether a wick or a closing price counts in your rules.',
      'A reclaim entry can still fail. Compare stop distance, execution costs and the next opposing price area before entering. Do not widen the stop to rescue a losing interpretation.',
    ],
  },
  {
    id: 'squeezes',
    title: 'Long squeezes and short squeezes',
    concepts: [
      'A short squeeze is a sharp rise that can force shorts to buy back. A long squeeze is a sharp fall that can force longs to sell.',
      'Forced exits can strengthen a move. A sharp move alone does not prove a squeeze happened.',
    ],
    example:
      'Short at $100 and close at $108: you lose $8 per coin before costs. Long at $100 and close at $92 gives the same price loss.',
    practice: [
      'Compare both directions.',
      'Watch for acceleration rather than assuming a reversal.',
      'Reduce size when a wider stop is needed.',
    ],
    mission:
      'Short 5 example coins at $100 and close at $108. Then consider a long of 5 coins from $100 to $92. Enter both loss amounts as positive numbers, before costs.',
    fields: ['Short loss ($)', 'Long loss ($)'],
    answer: [40, 40],
    hint: '5 \u00d7 8 in each case.',
    deep: [
      'Liquidation activity, open interest changes and price can support a squeeze interpretation, but public data may be delayed, incomplete or limited to one venue. Short covering is not the only reason prices rise.',
      'Funding and crowded positioning do not give a reliable countdown to a squeeze. Do not increase size simply because a squeeze narrative sounds convincing.',
    ],
  },
  {
    id: 'open_interest',
    title: 'Open interest: how many contracts remain open?',
    concepts: [
      'Volume counts contracts traded during a period. Open interest counts contracts still open at a point in time.',
      'Each open contract has a long and a short. Rising open interest alone does not say which side will win or how much leverage everyone uses.',
    ],
    example:
      'Open interest rises from 1,000 to 1,200 contracts: 200 more remain open, a 20% rise.',
    practice: [
      'Compare changes in price, volume and open interest in the example.',
      'List at least two possible explanations.',
      'Keep your risk budget unchanged when the interpretation is uncertain.',
    ],
    mission:
      'Open interest rises from 1,000 contracts to 1,200. What is the increase in contracts and in percent?',
    fields: ['Additional contracts', 'Increase (%)'],
    answer: [200, 20],
    hint: 'Subtract first; then divide the increase by 1,000 \u00d7 100.',
    deep: [
      'When both counterparties open new positions, open interest increases; when both close, it decreases. A transfer between an opening and closing participant can leave it unchanged. Trading volume still records the transaction.',
      'Contract counts and dollar-denominated open interest are different. Dollar value can increase just because price increased. Compare consistent units and venues; this course uses labeled example data, not a live OI feed.',
    ],
  },
  {
    id: 'crowding',
    title: 'Is the market crowded with leveraged positions?',
    concepts: [
      'Open interest, funding and liquidation data can add context when read together. No single number proves the whole market is overleveraged.',
      'High positive funding can make long positions expensive to hold. It does not guarantee price will fall.',
    ],
    example:
      'A $10,000 long paying 0.03% funding pays $3 per interval. Three intervals cost $9 if size and rate stay unchanged.',
    practice: [
      'Calculate the holding cost.',
      'Consider both a trend continuation and a forced-exit scenario.',
      'Check total account risk rather than taking the opposite side automatically.',
    ],
    mission:
      'A $10,000 long pays 0.03% funding three times. What is one payment and the total?',
    fields: ['One payment ($)', 'Total funding ($)'],
    answer: [3, 9],
    hint: '10,000 \u00d7 0.0003, then multiply by 3.',
    deep: [
      'A leverage-risk dashboard needs definitions: contract or dollar OI, funding interval, venue coverage, liquidations and price changes. Long/short account ratios count accounts under specific rules, not necessarily the notional position imbalance.',
      'Funding is an annualized or interval rate depending on the source; do not compare incompatible rates. Liquidation maps are estimates, not a list of guaranteed orders. The game does not show a fabricated live overleverage score.',
    ],
  },
  {
    id: 'vwap',
    title: 'VWAP: an average weighted by trading activity',
    concepts: [
      'VWAP gives prices with more traded volume more weight. It is often used as a session reference price.',
      'Above VWAP does not automatically mean buy. In a strong trend price can stay far from it.',
    ],
    example:
      'One coin trades at $100 and three at $104. VWAP is ($100 + $312) \u00f7 4 = $103.',
    practice: [
      'Calculate the example VWAP.',
      'Choose whether your idea follows the trend or expects a return to the average.',
      'Set a stop based on price structure, not only the VWAP line.',
    ],
    mission:
      'One coin trades at $100 and three at $104. What is total volume? What is VWAP?',
    fields: ['Total coins', 'VWAP ($)'],
    answer: [4, 103],
    hint: 'Add price \u00d7 volume, then divide by total volume.',
    deep: [
      'VWAP = sum(price \u00d7 volume) \u00f7 sum(volume). Chart implementations may approximate with typical price (high + low + close) / 3 for each bar. The selected session and data source affect the result.',
      'A VWAP pullback strategy needs explicit entry, invalidation and exit rules. A mean-reversion strategy needs conditions for avoiding strong trends. Test both after costs; VWAP is not a guarantee of fair value.',
    ],
  },
  {
    id: 'anchored_vwap',
    title: 'Choose where the VWAP calculation starts',
    concepts: [
      'Anchored VWAP starts from a chosen event or candle rather than a regular session reset.',
      'Choose the anchor for a reason before checking the result. Moving it until the chart looks perfect can fool you.',
    ],
    example:
      'Starting at an event: two coins at $100 and two at $110 produce a VWAP of $105. Older trades are left out.',
    practice: [
      'Choose and record an anchor in the example.',
      'Calculate only the trades from that point onward.',
      'Keep the original anchor while reviewing the result.',
    ],
    mission:
      'After your chosen anchor, 2 coins trade at $100 and 2 at $110. What is their total dollar value and anchored VWAP?',
    fields: ['Total traded value ($)', 'Anchored VWAP ($)'],
    answer: [420, 105],
    hint: '2 \u00d7 100 + 2 \u00d7 110; divide by 4.',
    deep: [
      'An anchor can be a preselected session start, event or swing. Selecting a swing after seeing the entire future path introduces hindsight. Different anchors answer different questions.',
      'The exercise teaches the calculation. Anchored VWAP is not yet a draggable live indicator in this terminal. Use the lesson data rather than treating a manually drawn line as a calculated VWAP.',
    ],
  },
  {
    id: 'divergence',
    title: 'When price and RSI disagree',
    concepts: [
      'Regular bullish divergence means price makes a lower low while RSI makes a higher low. Regular bearish divergence means price makes a higher high while RSI makes a lower high.',
      'It can warn that momentum is changing. It is not a promise of reversal or an entry by itself.',
    ],
    example:
      'Price lows move from $100 to $95, while RSI lows move from 25 to 35. Price fell further but RSI did not.',
    practice: [
      'Compare two matching price swings and RSI swings.',
      'Wait for your separate entry condition.',
      'Plan for the original trend to continue despite divergence.',
    ],
    mission:
      'Price lows: 100 then 95. RSI lows: 25 then 35. How many dollars lower is the second low? How many RSI points higher is the second reading?',
    fields: ['Price decrease ($)', 'RSI increase (points)'],
    answer: [5, 10],
    hint: '100 \u2212 95 and 35 \u2212 25.',
    deep: [
      'Pair swings consistently on the same timeframe. Different lookbacks can create different divergence signals, and identifying a swing may require later candles. Avoid using that later knowledge for an earlier test entry.',
      'A bearish example is price highs 100 then 105 with RSI highs 75 then 65. Regular divergence is commonly studied for potential reversals; combine it with structure and risk rather than counting it as independent proof.',
    ],
  },
  {
    id: 'hidden_divergence',
    title: 'Hidden divergence: a possible trend clue',
    concepts: [
      'Hidden bullish divergence means price makes a higher low while RSI makes a lower low. Hidden bearish divergence means price makes a lower high while RSI makes a higher high.',
      'Some traders study this as a possible continuation clue. First check that the trend and swing points are clearly defined.',
    ],
    example:
      'Price lows rise from $100 to $105 while RSI lows fall from 40 to 30. That is a hidden bullish pattern under these definitions.',
    practice: [
      'Name the trend first.',
      'Compare corresponding swings.',
      'Choose the price level that would invalidate continuation.',
    ],
    mission:
      'Price lows: 100 then 105. RSI lows: 40 then 30. How much higher is price? How many points lower is RSI?',
    fields: ['Higher low ($)', 'RSI decrease (points)'],
    answer: [5, 10],
    hint: '105 \u2212 100 and 40 \u2212 30.',
    deep: [
      'Regular divergence compares a new price extreme with weaker oscillator confirmation. Hidden divergence compares a retracement in price with a larger oscillator retracement. Terminology is a chart-reading convention, not a market law.',
      'For hidden bearish divergence, compare a lower price high with a higher RSI high in a defined downtrend. Both hidden patterns can fail; backtest the exact swing-selection and entry rules.',
    ],
  },
  {
    id: 'multi_timeframe',
    title: 'Start wide, then look closer',
    concepts: [
      'A larger timeframe helps show the wider direction and important areas. A smaller timeframe shows more detail for an entry.',
      'They describe the same market. Signals on three timeframes are not three independent votes.',
    ],
    example:
      'The wider chart is rising, but the small chart is falling toward support. That could be a pullback or the start of a bigger reversal.',
    practice: [
      'Mark context on 5m, then inspect 1m.',
      'Write what would change the wider idea.',
      'Use a stop that matches the trade horizon.',
    ],
    mission:
      'Your $10,000 account risk budget is 0.5%. A wider stop is $500 per BTC. How much money is the budget? How much BTC fits before costs?',
    fields: ['Risk budget ($)', 'BTC amount'],
    answer: [50, 0.1],
    hint: '10,000 \u00d7 0.005, then divide by 500.',
    deep: [
      'A top-down process separates context, setup and execution. Do not switch to a longer timeframe just to avoid admitting that the original trade failed.',
      'The game offers 1m and 5m simulated candles. Longer-term strategy validation requires additional data and holding periods; a short game session cannot represent all market conditions.',
    ],
  },
  {
    id: 'smc',
    title: 'SMC: turn chart labels into testable rules',
    concepts: [
      'Smart Money Concepts, or SMC, is a group of chart-reading ideas about structure, liquidity and strong price moves. Definitions vary between teachers.',
      'A break of structure is a move beyond a chosen swing. An order block is a selected candle area in that method, not proof that institutional orders are waiting there.',
    ],
    example:
      'A chosen swing high is $110. Price closes at $112. Under a close-above rule, that is a $2 break of the swing.',
    practice: [
      'Define your swing and break rules first.',
      'Mark the area and wait for the stated entry condition.',
      'Write the failure condition and risk budget before trading.',
    ],
    mission:
      'Your chosen swing high is $110. The candle closes at $112. How far above the swing is the close? If your rule requires a close above $110, is that rule met? Enter 1 for yes, 0 for no.',
    fields: ['Close above swing ($)', 'Rule met (1/0)'],
    answer: [2, 1],
    hint: '112 \u2212 110. Then check the stated rule.',
    deep: [
      'Terms such as BOS, CHoCH and order block are not standardized across all SMC teaching. State which price, wick or closing condition counts, and what invalidates an area. Otherwise the method becomes impossible to test fairly.',
      'These labels are hypotheses for organizing price action. They do not reveal hidden institutional intent or establish a profitable edge. Avoid counting several labels derived from the same price move as separate evidence.',
    ],
  },
  {
    id: 'ict',
    title: 'ICT: gaps, ranges and a complete setup',
    concepts: [
      'ICT is a named price-action teaching framework. We examine specific chart rules without treating them as guaranteed market behavior.',
      'A commonly used fair value gap is a three-candle pattern with space between the first and third candles. The area does not have to fill.',
    ],
    example:
      'If candle one has a high of $100 and candle three has a low of $103, the bullish gap area is $100\u2013103: $3 wide.',
    practice: [
      'Define the three-candle area in the example.',
      'Wait for your chosen return and confirmation rule.',
      'Reject the trade if stop distance or costs do not fit the risk budget.',
    ],
    mission:
      'Candle one high is $100; candle three low is $103. What is the gap width and midpoint?',
    fields: ['Gap width ($)', 'Gap midpoint ($)'],
    answer: [3, 101.5],
    hint: '103 \u2212 100. Midpoint is (100 + 103) \u00f7 2.',
    deep: [
      'This course defines a bullish FVG by the non-overlap between candle one high and candle three low, with a strong middle candle. Bearish FVGs reverse the relationship. It is a chart pattern, not an exchange order-book gap or a guaranteed price magnet.',
      'Premium and discount often mean above and below the midpoint of a chosen dealing range. That does not establish fundamental value. Session or kill-zone rules require an explicit timezone and daylight-saving handling. Test sweep \u2192 displacement \u2192 return rules with failures and costs.',
    ],
  },
  {
    id: 'daily_risk',
    title: 'Risk checkpoint: when to stop for the day',
    concepts: [
      'Choose a daily loss limit before trading. Reaching it means stopping, even if another setup looks attractive.',
      'A fresh deposit, bigger leverage or a new strategy does not erase the losses already taken.',
    ],
    example:
      'With a $200 daily limit and $150 already lost, only $50 remains in the planned daily budget. A trade risking $100 does not fit.',
    practice: [
      'Write a daily loss limit.',
      'Subtract losses already taken.',
      'Reduce the next planned risk or skip the trade.',
    ],
    mission:
      'Your daily limit is $200 and you have lost $150. How much remains? Does a trade risking $100 fit? Enter 1 for yes or 0 for no.',
    fields: ['Remaining budget ($)', 'Trade fits (1/0)'],
    answer: [50, 0],
    hint: '200 \u2212 150. Compare the remaining amount with 100.',
    deep: [
      'Decide in advance whether the limit includes unrealized losses and trading costs, and whether gains restore any budget. Consistent definitions prevent moving the goalposts.',
      'The terminal does not enforce a daily session lock. This checkpoint asks you to apply your written rule. A stop order can overshoot, so a planned limit is not a guaranteed maximum loss.',
    ],
  },
  {
    id: 'trade_management',
    title: 'Manage an open trade without changing the rules',
    concepts: [
      'Decide before entry whether you will take partial profits, move a stop or close the whole trade.',
      'Moving a stop farther away increases risk. Moving it to entry does not make the trade free because costs and gaps remain.',
    ],
    example:
      'A $100 price risk can become $150 if you move the stop 50% farther away without reducing quantity.',
    practice: [
      'Compare your current stop with the original plan.',
      'Recalculate risk before any change.',
      'Review whether the change followed a written rule.',
    ],
    mission:
      'You hold 0.1 BTC. Entry is $50,000. Moving the stop from $49,000 to $48,500 changes the price risk from what amount to what amount? Leave out costs.',
    fields: ['Original risk ($)', 'New risk ($)'],
    answer: [100, 150],
    hint: '0.1 \u00d7 each entry-to-stop distance.',
    deep: [
      'Partial exits change remaining exposure and total realized plus unrealized result. Record the weighted result, not just the best exit price. A trailing rule needs a clear update frequency and trigger.',
      'This terminal supports editing a stop or target and closing the full position. Partial exits and automatic trailing stops are concepts to test separately, not currently executable order types here.',
    ],
  },
  {
    id: 'strategy_lab',
    title: 'Compare strategies without chasing the winner',
    concepts: [
      'Compare clear rules on data they were not designed on. Include fees, bad fills, losing streaks and trades you skipped.',
      'Trend pullbacks, breakout retests and range reversals suit different conditions. No strategy must be traded in every market.',
    ],
    example:
      'Strategy A makes $120 before $50 costs. Strategy B makes $100 before $20 costs. Their net results are $70 and $80.',
    practice: [
      'Write one setup with a no-trade condition.',
      'Test the same rules on another period.',
      'Compare net result, drawdown and consistency.',
    ],
    mission:
      'A makes $120 with $50 costs. B makes $100 with $20 costs. Calculate both net results. Which is higher? Enter 1 for A or 2 for B.',
    fields: ['A net ($)', 'B net ($)', 'Higher net (1/2)'],
    answer: [70, 80, 2],
    hint: 'Subtract costs for each. This tiny sample cannot establish which strategy is reliably better.',
    deep: [
      'Use an out-of-sample period and avoid repeatedly tuning against that same test set. Include sensitivity to nearby parameter choices; an edge that disappears with tiny changes may be overfit.',
      'Profit alone is insufficient. Compare sample size, risk taken, drawdown, exposure time and execution assumptions. Simulation fills and human behavior can differ from live conditions.',
    ],
  },
  {
    id: 'platform_risk',
    title: 'Risks outside the chart',
    concepts: [
      'A good chart setup does not protect you from platform outages, account theft or sending assets to the wrong place.',
      'Practice account security and understand the product before considering real money. Never share a seed phrase or recovery codes.',
    ],
    example:
      'A platform outage may stop you editing an order. A local note is not the same as a confirmed server-side stop.',
    practice: [
      'Check where protective orders live.',
      'Write an outage plan that does not assume guaranteed access.',
      'Separate money you can afford to lose from essential spending.',
    ],
    mission:
      'A message asks for your wallet seed phrase to unlock a prize. Should you share it? Enter 1 for yes or 0 for no.',
    fields: ['Share the seed phrase (1/0)'],
    answer: [0],
    hint: 'A seed phrase can give control of a wallet. Never provide it to a prize message.',
    deep: [
      'Counterparty, custody, stablecoin, connectivity and contract risks are separate from price risk. Fees, taxes and product availability depend on venue and jurisdiction. Check authoritative current rules when relevant.',
      'Use strong unique authentication and verify destinations independently. This game holds no real assets and completing it does not assess your financial circumstances or authorize trading real money.',
    ],
  },
  {
    id: 'advanced_plan',
    title: 'Final review: defend your plan and your risk',
    concepts: [
      'A complete plan explains the market context, entry rule, invalidation, position size, costs and when to stop.',
      'A successful review includes losing examples and reasons to skip. The goal is sound decisions, not confidence without evidence.',
    ],
    example:
      'On $10,000, 0.5% planned risk is $50. With $500 risk per BTC, 0.1 BTC fits before costs. A tighter daily budget may mean skipping even that trade.',
    practice: [
      'Choose one strategy and write all its rules.',
      'Practice wins, losses and a skipped setup.',
      'Review the evidence and continue simulated testing after the course.',
    ],
    mission:
      'Your account is $10,000. Risk is 0.5% and stop distance $500 per BTC. Find the budget and BTC amount before costs. Your remaining daily loss budget is only $30: does the planned trade fit? Enter 1 or 0.',
    fields: ['Risk budget ($)', 'BTC amount', 'Fits daily limit (1/0)'],
    answer: [50, 0.1, 0],
    hint: '10,000 \u00d7 0.005; divide by 500. Then compare the planned loss with $30.',
    deep: [
      'Your review should include a setup definition, examples selected without hindsight, trade log, net expectancy, drawdown, risk limits, and operational failure plan. Document what is still unknown.',
      'Finishing these lessons is course completion, not proof of a profitable strategy or readiness for real-money trading. More indicators do not replace tested rules and controlled risk.',
    ],
  },
];
