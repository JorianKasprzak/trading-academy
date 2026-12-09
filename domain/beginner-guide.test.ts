import { describe, it, expect } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import BeginnerOrder, {
  needsFirstTradeGuide,
} from '../components/beginner-order';
import { initialPlayer, buy, close } from './trading';
import { walletQuantity } from './sizing';

describe('First-trade guidance', () => {
  it('guides both beginner choices until a qualifying trade is finished', () => {
    for (const experience of ['Never traded', 'Beginner']) {
      const p = initialPlayer('GuideTest', experience);
      expect(needsFirstTradeGuide(p)).toBe(true);
      const quantity = walletQuantity(p.cash, 6400000, 'long', 1, 5);
      const opened = buy(p, quantity, 6400000, 720, 'guide-buy');
      expect(needsFirstTradeGuide(opened)).toBe(true);
      expect(needsFirstTradeGuide(close(opened, 6390000, 725))).toBe(true);
      const finished = close(opened, 6390000, 733);
      expect(finished.missionComplete).toBe(true);
      expect(finished.xp).toBe(50);
      expect(needsFirstTradeGuide(finished)).toBe(false);
    }
  });
  it('keeps intermediate and experienced traders out of the beginner flow', () => {
    for (const experience of ['Intermediate', 'Experienced'])
      expect(needsFirstTradeGuide(initialPlayer('Other', experience))).toBe(
        false,
      );
  });
  it('renders the real buy button, practice budget, and full-controls escape', () => {
    const props = {
      player: initialPlayer('GuideTest', 'Beginner'),
      price: 6400000,
      busy: false,
      onOrder: async () => {},
      onAdvanced: () => {},
    };
    const html = renderToStaticMarkup(createElement(BeginnerOrder, props));
    expect(html).toContain('id="first-trade-buy"');
    expect(html).toContain('BUY BITCOIN');
    expect(html).toContain('5% of your available wallet');
    expect(html).toContain('full order controls');
    expect(
      renderToStaticMarkup(
        createElement(BeginnerOrder, { ...props, busy: true }),
      ),
    ).toContain('disabled=""');
  });
});
