import { beginnerLessons } from './beginner-lessons';
const prompts: Record<string, string> = {
  zones:
    'Mark support and resistance from repeated reactions. Record both zones and your invalidation in the trade plan. Observe whether price holds or breaks the area before closing.',
  volume:
    'Compare the latest volume bars with recent activity. Write whether participation supports your entry, then compare the outcome with your expectation.',
  risk: 'Choose a loss budget before entry. Record entry, invalidation price and the BTC size you calculated. Check the actual result against your planned loss.',
  shorts:
    'Practice SHORT trades: identify a bearish idea and an invalidation above entry. Explain why a falling price helps your position. Only shorts count for this mission.',
  liquidation:
    'Estimate how much collateral a sharp adverse move could consume. Record the distinction between your intended exit and forced liquidation. Keep this exercise at 1×.',
  leverage:
    'Practice at 2× with a small position. Record exposure, collateral and the effect of a 1% adverse move. Only leveraged trades count for this mission.',
  funding:
    'Estimate a funding payment from exposure and the lesson rate. Record how long you intend to hold. Funding is a calculation exercise; this simulator does not charge periodic funding.',
  candles:
    'Describe the body and wicks of the latest completed candle before entering. Compare your interpretation with the following candles.',
  orders:
    'Record why a market order suits this entry and the fill you expect. Compare the actual fill; limit and stop orders here remain handbook exercises.',
  costs:
    'Estimate both trading fees and spread before entry. After closing, check whether the move covered these costs.',
  atr: 'Estimate recent candle ranges and how volatility changes sensible position size. Write a smaller size for larger expected swings.',
  reward:
    'Record entry, invalidation and target. Calculate the planned reward-to-risk ratio, then compare the result after fees.',
  structure:
    'Identify recent swing highs and lows. Write whether the market is trending or ranging and what would invalidate that reading.',
  sma: 'Calculate a short average from recent closes. Use it as context for a trade and record its lag, rather than assuming a crossover guarantees profit.',
  ema: 'Compare the recent direction with a faster weighted average. Record how a quick change could create a false signal.',
  rsi: 'Assess momentum using the lesson method. Explain why a strong or weak reading alone does not guarantee a reversal.',
  profile:
    'Use the handbook volume-profile example to plan a hypothetical reaction at a high-volume area. In the terminal record price acceptance or rejection; live volume profile is not plotted.',
  liquidity:
    'Record how spread and available liquidity could affect an exit. Compare the simulated fill; the simulator does not recreate a full order book.',
  correlation:
    'Describe how another correlated BTC position would change total risk. Practice one position within that combined budget.',
  expectancy:
    'Use your recent closed trades to estimate win rate and average win/loss. Record why this small sample remains uncertain.',
  drawdown:
    'Review equity loss from your recent peak. Set a lower risk budget or a break condition before your next entry.',
  psychology:
    'Record the reason for entering and your emotional state. After closing, identify whether you followed the plan, regardless of profit.',
  backtesting:
    'Write one repeatable setup rule before entry. Collect new outcomes without changing the rule to fit each result.',
  news: 'Plan for a hypothetical news shock: write the possible gap, intended response and why a planned exit price may not be available.',
  final:
    'Combine context, entry, invalidation, size, fees and exit plan. Review each closed trade against the plan and your cumulative results.',
};
export const practicePrompt = (id?: string) =>
  id
    ? beginnerLessons[id]?.practice.join(' ') ||
      prompts[id] ||
      'Apply the lesson and review the result.'
    : 'Open a small BTC spot position, observe it for at least 12 seconds, then close it. Use at least $100 simulated exposure.';
