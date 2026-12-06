import { advancedLessons } from './advanced-lessons';
export type BeginnerLesson = {
  title: string;
  concepts: string[];
  example: string;
  practice: string[];
  mission?: string;
  fields?: string[];
  hint?: string;
};
export const beginnerLessons: Record<string, BeginnerLesson> = {
  zones: {
    title: 'Where does price bounce? (support & resistance)',
    concepts: [
      'Support is an area where price stopped falling before. Resistance is an area where price stopped rising.',
      'Draw a small area, not one perfect price. The next visit can break through it.',
    ],
    example:
      'Price bounces near $100 and turns down near $110. Mark support around $100 and resistance around $110.',
    practice: [
      'Find repeated turns.',
      'Draw a zone around each group of turns.',
      'Try a small trade and watch whether the zone holds.',
    ],
  },
  volume: {
    title: 'How much trading is happening? (volume)',
    concepts: [
      'The bars below the chart show how much was bought and sold during each candle. A taller bar means more trading.',
      'If price moves above resistance with a tall volume bar, more trading took place during that move. Price can still fall back.',
    ],
    example:
      'Price breaks above $64,000, then returns to it. If it bounces, old resistance may become new support. This return is called a retest.',
    practice: [
      'Mark the old resistance.',
      'Compare the breakout volume with earlier bars.',
      'Watch the retest. Try a small long only if your idea still makes sense.',
    ],
  },
  risk: {
    title: 'How much could you lose? (position sizing)',
    concepts: [
      'Choose how much money you are willing to lose on this trade first. That is your planned risk.',
      'Next, choose a stop-loss: a price that tells the game to close your trade. Then choose the BTC amount to fit your risk.',
    ],
    example:
      'With $10,000, a 1% risk budget is $100. Buying 0.1 BTC at $50,000 with a stop at $49,000 risks about $100 before costs. The trade is worth $5,000.',
    practice: [
      'Choose a stop price where your idea would no longer make sense.',
      'Select 1% in the order panel to calculate a BTC amount, including estimated costs.',
      'Check the estimated loss before opening. Money used for a trade is different from money at risk.',
    ],
  },
  shorts: {
    title: 'Trading a falling price (short selling)',
    concepts: [
      'Buying, also called going long, benefits when price rises. A short benefits when price falls.',
      'A short loses money when price rises. Its stop-loss goes above the current price.',
    ],
    example:
      'Short 3 example coins at $200 and close at $180: you make $20 per coin, or $60 before costs.',
    practice: [
      'Look for a falling price with small bounces.',
      'Choose SHORT and place a stop above the price.',
      'Close and compare the price change with your result.',
    ],
  },
  liquidation: {
    title: 'When the platform closes your trade',
    concepts: [
      'Margin is money set aside to cover losses on a trade. Leverage lets you open a trade larger than this amount.',
      'If too little margin remains, the platform can force the trade to close. This is liquidation. Plan your own stop before that point.',
    ],
    example:
      'If you set aside $100 and must keep $20, there is $80 of loss room in this simplified example.',
    practice: [
      'Compare the full trade value with the money set aside.',
      'Plan a stop before forced closure would happen.',
      'Watch how an adverse move reduces the remaining money.',
    ],
  },
  leverage: {
    title: 'A bigger trade with less money set aside',
    concepts: [
      'With 2\u00d7 leverage, the trade is twice the money set aside. With 5\u00d7, it is five times as large.',
      'Price changes act on the full trade value. Leverage alone does not tell you your account risk; trade size and stop distance matter too.',
    ],
    example:
      'Set aside $1,000 at 5\u00d7 to open a $5,000 trade. A 3% fall loses $150 before costs: 15% of the money set aside.',
    practice: [
      'Start with a small 2\u00d7 practice trade.',
      'Compare full trade value, money set aside, and loss at your stop.',
      'Keep size sensible: more leverage does not earn more XP.',
    ],
  },
  funding: {
    title: 'Payments while a trade stays open (funding)',
    concepts: [
      'Some crypto contracts have regular payments between longs and shorts. These are called funding payments.',
      'They use the full trade value. Who pays can change. This game teaches the calculation but does not yet charge ongoing funding.',
    ],
    example:
      'A $5,000 trade at 0.02% funding costs $1 per payment in this example. Three payments cost $3.',
    practice: [
      'Work out one payment.',
      'Count how many payments the trade would stay open for.',
      'Subtract them from the expected result.',
    ],
  },
  candles: {
    title: 'Reading one candle',
    concepts: [
      'A candle shows where price started, ended, and the highest and lowest price in between.',
      'The thick part connects start and finish. The thin lines show the extremes. One candle cannot tell you the next move.',
    ],
    example:
      'Starting at $50 and ending at $55 makes a $5 body. A high of $58 and low of $48 make a $10 total range.',
    practice: [
      'Choose a finished candle.',
      'Find its start, finish, high, and low.',
      'Describe the move in one plain sentence.',
    ],
  },
  orders: {
    title: 'Buy now or wait for your price?',
    concepts: [
      'A market order trades straight away at an available price. A limit order waits for your price or better.',
      'A stop-loss starts a closing order when its price is reached. The final price can be worse if the market jumps.',
    ],
    example:
      'A buy limit at $50 waits until you can buy for $50 or less. If that never happens, you buy nothing. Limit orders are a lesson exercise here.',
    practice: [
      'Check the actual price after buying.',
      'Compare it with the price you saw before clicking.',
      'Try a stop-loss and inspect its closing price.',
    ],
  },
  costs: {
    title: 'What do you keep after costs?',
    concepts: [
      'You pay a fee when you buy and when you sell. The immediate buy price is also usually higher than the sell price; that gap is the spread.',
      'A price gain is not your final profit. Subtract all trading costs.',
    ],
    example:
      'Buy for $1,000 and sell for $1,020: the price gain is $20. With $2 total costs, you keep $18.',
    practice: [
      'Check the opening fee.',
      'Compare the price gain with your final result after closing.',
      'Check whether a small move covers the costs.',
    ],
  },
  reward: {
    title: 'Compare possible loss and possible profit',
    concepts: [
      'A stop-loss is your planned losing exit. A take-profit is your planned winning exit.',
      'R means your original planned loss. Risking $10 to make $20 is a possible gain of 2R. It does not tell you how often you will win.',
    ],
    example:
      'Buy at $50, stop at $48, target $56: $2 risk for $6 possible gain, or 3R before costs.',
    practice: [
      'Choose a stop and a target.',
      'Compare possible loss and profit after costs.',
      'Review the trade if your original idea stops making sense.',
    ],
  },
  structure: {
    title: 'Is price moving up, down, or sideways?',
    concepts: [
      'In an upward trend, the turning highs and lows often get higher. In a downward trend, they often get lower.',
      'Look at a series of moves. One green candle does not make an upward trend.',
    ],
    example:
      'Lows at $100, $104, and $108 are rising. A later move below $108 is a reason to review that idea.',
    practice: [
      'Mark several highs and lows.',
      'Describe the main direction.',
      'Choose a move that would make you reconsider.',
    ],
  },
  sma: {
    title: 'A smoother price line (moving average)',
    concepts: [
      'A moving average joins average prices into a line. It helps you see the direction with less noise.',
      'An SMA gives each price equal weight. It looks backward, so it reacts after price moves.',
    ],
    example:
      'The average of $100, $102, and $104 is $102: add them, then divide by three.',
    practice: [
      'Average three finished candle prices.',
      'Compare the average with the latest price.',
      'Use it as context, not an automatic buy instruction.',
    ],
  },
  ema: {
    title: 'An average that reacts faster (EMA)',
    concepts: [
      'An EMA gives newer prices more weight than older prices. It reacts faster than a similar SMA.',
      'Faster is not always better. A brief price move can also give a misleading signal.',
    ],
    example:
      'If the old average is $100 and the new price is $108, a half-and-half calculation gives $104.',
    practice: [
      'Compare recent moves with the lesson average.',
      'Consider why a faster response can also be wrong more often.',
      'Keep a clear stop-loss plan.',
    ],
  },
  atr: {
    title: 'How big are the price swings? (ATR)',
    concepts: [
      'Price sometimes moves calmly and sometimes makes big jumps. Bigger swings mean higher volatility.',
      'ATR measures the average size of these moves. A wider stop needs a smaller trade to keep the same planned loss.',
    ],
    example:
      'An $8 stop distance and an $80 risk budget allow 10 example coins before costs.',
    practice: [
      'Compare recent candle sizes.',
      'Choose a stop that fits your idea.',
      'Reduce the amount if the stop needs to be farther away.',
    ],
  },
  rsi: {
    title: 'How strong was the recent move? (RSI)',
    concepts: [
      'RSI compares recent upward moves with recent downward moves. Its number runs from 0 to 100.',
      'A high reading means recent upward moves were strong. It does not mean price must now fall.',
    ],
    example:
      'If average gains are three times average losses, the lesson formula gives an RSI of 75.',
    practice: [
      'Look at the recent direction.',
      'Do not sell only because RSI is high.',
      'Compare momentum with the price areas you already know.',
    ],
  },
  profile: {
    title: 'At which prices did people trade most?',
    concepts: [
      'Normal volume bars group trades by time. A volume profile groups them by price.',
      'The busiest price area is called the POC. It shows past activity, not guaranteed support.',
    ],
    example:
      'If 100 of 200 example coins traded at $100, that price accounts for 50% of the total.',
    practice: [
      'Find the longest bar in the lesson.',
      'Compare that price with repeated price visits.',
      'Practice here: the game chart does not yet have a full live volume profile.',
    ],
  },
  liquidity: {
    title: 'Can you buy enough at that price?',
    concepts: [
      'There may not be enough for sale at the cheapest price. Part of a larger order can cost more.',
      'A worse price than expected is called slippage. It can also affect a stop-loss.',
    ],
    example:
      'Two coins cost $100 each and the next ones cost $101. Buying four costs $402, or $100.50 each on average.',
    practice: [
      'Compare the expected and actual fill price.',
      'Think about how a larger order could cost more.',
      'Leave room for unexpected execution costs.',
    ],
  },
  correlation: {
    title: 'Different trades can share the same risk',
    concepts: [
      'Two coins may often fall together. Owning both may spread risk less than you expect.',
      'Add up what you could lose if several trade ideas fail together.',
    ],
    example: 'Two losses of $300 total $600. That is 6% of a $10,000 account.',
    practice: [
      'Think about other similar trades.',
      'Add their possible losses.',
      'Check the total against your plan.',
    ],
  },
  expectancy: {
    title: 'What do many trades add up to?',
    concepts: [
      'You do not need every trade to win. Both how often you win and the size of wins and losses matter.',
      'A few trades may be luck. Test clear rules over more examples before drawing conclusions.',
    ],
    example:
      'Eight wins of 2R make 16R. Twelve losses of 1R lose 12R. That leaves 4R across 20 trades, or 0.2R per trade before costs.',
    practice: [
      'Review several closed trades together.',
      'Compare average wins with average losses.',
      'Keep testing the same rules on new examples.',
    ],
  },
  drawdown: {
    title: 'How far below your best balance are you?',
    concepts: [
      'Drawdown is the fall from an earlier highest account value.',
      'After a loss, a bigger percentage gain is needed to recover. A 20% loss is not fixed by a 20% gain.',
    ],
    example:
      'Falling from $11,000 to $8,800 is a 20% loss. Gaining $2,200 from $8,800 takes a 25% rise.',
    practice: [
      'Find the earlier highest account value.',
      'Compare it with the current value.',
      'Follow your rule for reducing risk or taking a break.',
    ],
  },
  psychology: {
    title: 'Following your plan after a loss',
    concepts: [
      'After losing, you may want to trade bigger to win it back quickly. That can make the loss worse.',
      'Choose a pause rule before trading. Judge whether you followed your plan, not just whether you won.',
    ],
    example:
      'If your practice plan says stop after two losses, do not open a third trade after two losses.',
    practice: [
      'Write one clear reason for entering.',
      'Choose when you will take a break.',
      'Check whether you followed your rule after closing.',
    ],
  },
  backtesting: {
    title: 'Try your rules on past prices',
    concepts: [
      'Backtesting means applying your trade rules to old price data. At each step, only use what was known then.',
      'Test on new data too. Rules that fit one old chart may fail elsewhere.',
    ],
    example:
      'If a signal appears when a candle finishes, you cannot pretend you entered before seeing that finish.',
    practice: [
      'Write rules before checking results.',
      'Hide future candles while making decisions.',
      'Include costs and test another period.',
    ],
  },
  news: {
    title: 'When news makes price jump',
    concepts: [
      'News can make prices move suddenly. Trading can also become more expensive or harder to fill.',
      'A stop can close beyond the price you chose. Plan for a worse result too.',
    ],
    example:
      'A stop at $99 may close near $97 after a jump. The loss is larger than the original plan.',
    practice: [
      'Check what a sudden jump would do.',
      'Compare that loss with your budget.',
      'Skipping a trade is also a valid decision.',
    ],
  },
  final: {
    title: 'Put your trading plan together',
    concepts: [
      'Combine your entry reason, stop, trade amount, target, and review into one clear plan.',
      'Finishing the course means you practiced the lessons. It does not guarantee profits or readiness to trade real money.',
    ],
    example:
      'Before entering, explain: why here, when am I wrong, how much could I lose, and how will I review it?',
    practice: [
      'Write the complete plan.',
      'Practice it and include all costs.',
      'Review both your decisions and the result.',
    ],
  },
};

const simpleExercises = {
  shorts: {
    mission:
      'Short 3 example coins at $200. What is your profit if you close at $180? What is your result if you close at $230? Use a minus sign for a loss. Leave out costs.',
    fields: ['Profit at $180 ($)', 'Result at $230 ($)'],
    hint: 'For each answer: 3 \u00d7 ($200 \u2212 closing price).',
  },
  liquidation: {
    mission:
      'Buy 1 example coin at $1,000. You set aside $100, and this example forces closure when only $20 remains. How much loss fits between $100 and $20? At which coin price does that happen? Leave out costs.',
    fields: ['Loss room ($)', 'Forced closing price ($)'],
    hint: '$100 \u2212 $20 gives loss room. Subtract that loss from $1,000.',
  },
  leverage: {
    mission:
      'Set aside $1,000 at 5\u00d7 leverage and buy. Price falls 3%. What is the full trade value? How much money do you lose? What percent of your $1,000 is that? Leave out costs.',
    fields: [
      'Full trade value ($)',
      'Loss ($)',
      'Loss as % of money set aside',
    ],
    hint: 'Multiply $1,000 by 5. Multiply that answer by 3%. Divide the loss by $1,000, then multiply by 100.',
  },
  funding: {
    mission:
      'Your long stays worth $5,000. You pay 0.02% funding three times. Your profit before costs is $40 and trading fees total $4. What is total funding? How much profit remains?',
    fields: ['Total funding ($)', 'Profit after all costs ($)'],
    hint: '$5,000 \u00d7 0.0002 \u00d7 3. Subtract this and $4 from $40.',
  },
  candles: {
    mission:
      'A candle starts at $100, reaches a high of $112 and a low of $97, then ends at $108. How big is its thick body? How big is the full high-to-low range?',
    fields: ['Body size ($)', 'High minus low ($)'],
    hint: 'Body: $108 \u2212 $100. Full range: $112 \u2212 $97.',
  },
  orders: {
    mission:
      'You will pay no more than $101. Available prices arrive in this order: $104, $103, $102, $100, $99. At which step (1\u20135) can you first buy? At what price? Assume enough coins are available.',
    fields: ['First suitable step (1\u20135)', 'Buy price ($)'],
    hint: 'Find the first price of $101 or less.',
  },
  costs: {
    mission:
      'Buy 10 example coins at $100.20 each and sell at $101.80. Each purchase and sale charges 0.1% of its value. Round each fee to cents. Find the price gain, both fees together, and profit after fees.',
    fields: [
      'Price gain before fees ($)',
      'Total fees ($)',
      'Profit after fees ($)',
    ],
    hint: 'Buying costs $1,002 before fees; selling returns $1,018 before fees. Calculate 0.1% of each amount.',
  },
  reward: {
    mission:
      'Buy an example coin at $200, with a stop at $195 and target at $210. You plan to risk $100 before costs. How many coins fit? How many times your risk is the possible profit?',
    fields: ['Number of example coins', 'Possible profit in R'],
    hint: 'Risk per coin is $5. Divide $100 by $5. Compare the $10 possible gain per coin with its $5 risk.',
  },
  structure: {
    mission:
      'Price turns at $100, $110, $104, $115, $108, and $118. It then closes at $106. What was the last turning low? How many dollars below that low is $106?',
    fields: ['Last turning low ($)', 'Distance below that low ($)'],
    hint: 'The final low before $118 was $108. Compare it with $106.',
  },
  sma: {
    mission:
      'Closing prices are 100, 102, 104, 106, and 108. Average the last three. Then a new close of 102 arrives: average the latest three again. Round to two decimals.',
    fields: ['Average now ($)', 'Average after new close ($)'],
    hint: 'First use 104, 106, 108. Then use 106, 108, 102. Add each group and divide by 3.',
  },
  ema: {
    mission:
      'Use half the previous average plus half the new price. Start with an EMA of $100. New prices are $108, then $104. Calculate the EMA after each price.',
    fields: ['EMA after $108', 'EMA after $104'],
    hint: 'First: 0.5 \u00d7 100 + 0.5 \u00d7 108. Use that answer as the old average for the next step.',
  },
  atr: {
    mission:
      'The last candle ended at $100. The next candle has a low of $102 and a high of $108. What is the range including the jump from $100? Next: ATR is $4, stop distance is 2 \u00d7 ATR, and your risk budget is $80. How many example coins fit?',
    fields: ['Range including the jump ($)', 'Number of example coins'],
    hint: 'The greatest distance is $108 \u2212 $100. For size, divide $80 by (2 \u00d7 $4).',
  },
  rsi: {
    mission:
      'Average upward movement is 3; average downward movement is 1. First calculate RS = 3 \u00f7 1. Then calculate RSI = 100 \u2212 100 \u00f7 (1 + RS).',
    fields: ['RS: upward divided by downward', 'RSI'],
    hint: 'Put the first answer into the place marked RS in the second formula.',
  },
  profile: {
    mission:
      'Trading totals: 20 coins at $98, 40 at $99, 100 at $100, 30 at $101, and 10 at $102. Which price had the most trading? What percentage of all trading happened there?',
    fields: ['Busiest price: POC ($)', 'Share of total trading (%)'],
    hint: 'Add all quantities. Divide the largest quantity by the total, then multiply by 100.',
  },
  liquidity: {
    mission:
      'For sale: 2 example coins at $100, 3 at $101, and 5 at $103. Buy 4 coins, starting with the cheapest. What is the total cost? What is the average price per coin?',
    fields: ['Total cost ($)', 'Average price ($)'],
    hint: 'Buy 2 at $100 and 2 at $101. Add the costs, then divide by 4.',
  },
  correlation: {
    mission:
      'Your account holds $3,000 in coin A, $2,000 in coin B, and $5,000 cash. A falls 10%; B falls 15%. Cash stays unchanged. What is the total loss? What percent of the whole account is it?',
    fields: ['Total loss ($)', 'Account loss (%)'],
    hint: 'Add 10% of $3,000 and 15% of $2,000. Divide by $10,000, then multiply by 100.',
  },
  expectancy: {
    mission:
      'Of 20 trades, 8 win an average of 2R each. The other 12 lose 1R each. What percentage wins? What is the average result per trade in R before costs?',
    fields: ['Winning trades (%)', 'Average result in R'],
    hint: '8 \u00f7 20 \u00d7 100. Then (8 \u00d7 2 \u2212 12 \u00d7 1) \u00f7 20.',
  },
  drawdown: {
    mission:
      'Your account goes from $10,000 to $11,000, then $8,800, then $9,900. What was the largest percentage fall from a previous high? What gain percentage was needed from $8,800 to recover $11,000?',
    fields: ['Largest fall from a high (%)', 'Gain needed to recover (%)'],
    hint: 'The loss was $2,200. Divide by $11,000 for the fall, or $8,800 for recovery. Multiply each by 100.',
  },
  psychology: {
    mission:
      'Your plan says: stop after two losses in a row, and risk no more than 1% on any trade. You have just lost twice. How many more trades should you open today? What is the planned risk limit per trade?',
    fields: ['More trades today', 'Risk limit per trade (%)'],
    hint: 'Follow the rule written before the losses: pause now, and keep the original risk limit.',
  },
  backtesting: {
    mission:
      'Closing prices are 100, 95, 90, and 92. A signal becomes known after the close at 90. What is that signal price? If the next available opening price is 91, what price can your test use to enter?',
    fields: ['Signal price ($)', 'Next available entry price ($)'],
    hint: 'The signal is known at 90. You can only enter afterward, at the stated next opening price.',
  },
  news: {
    mission:
      'Buy 10 example coins at $100 with a stop at $98. News makes the next available exit $94. What was the planned price loss? What is the actual price loss? How many times the plan is the actual loss? Leave out costs.',
    fields: [
      'Planned loss ($)',
      'Actual loss ($)',
      'Actual loss divided by plan',
    ],
    hint: '10 \u00d7 (100 \u2212 98), then 10 \u00d7 (100 \u2212 94). Divide actual loss by planned loss.',
  },
  final: {
    mission:
      'Buy at $1,000 with a stop at $950 and a $100 risk budget before costs. How many example coins fit? Price jumps and you close at $940: what is the price loss? Add a 0.1% fee on entry and exit, plus two funding payments of 0.01% of the original trade value. What is the total loss?',
    fields: [
      'Number of example coins',
      'Price loss at actual exit ($)',
      'Loss including fees and funding ($)',
    ],
    hint: 'Size: 100 \u00f7 50. Actual loss: quantity \u00d7 60. Add 0.1% of both trade values and two payments of 0.01% of the original value.',
  },
};
for (const [id, exercise] of Object.entries(simpleExercises))
  Object.assign(beginnerLessons[id], exercise);

beginnerLessons.first = {
  title: 'Your first purchase',
  concepts: [
    'Buy a small amount of BTC with virtual money. If its price rises, your BTC is worth more; if it falls, it is worth less.',
    'Close the trade to sell your BTC. Profit or loss is the difference after trading costs.',
  ],
  example:
    'Buy $100 of BTC. If its value rises to $105, the price gain is $5 before costs.',
  practice: [
    'Choose a small BTC amount worth at least $100.',
    'Buy and watch the chart for at least 12 seconds.',
    'Close the trade and review the result.',
  ],
};

for (const lesson of advancedLessons) beginnerLessons[lesson.id] = lesson;
beginnerLessons.final.title = 'Foundation review: put your plan together';

beginnerLessons.leverage.concepts.push(
  'This terminal uses isolated margin. Cross margin can draw on a shared collateral pool and expose more account funds; the advanced comparison explains the difference.',
);
beginnerLessons.funding.concepts.push(
  'Read funding with price and open interest, not as a buy or sell signal. Open interest counts contracts still open; a later lesson teaches the details.',
);
