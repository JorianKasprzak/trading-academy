'use client';
import type { Player } from '../domain/trading';
import { fee, fillPrice, value } from '../domain/trading';
import { walletQuantity } from '../domain/sizing';

export const needsFirstTradeGuide = (p: Player) =>
  !p.missionComplete && ['Never traded', 'Beginner'].includes(p.experience);

export default function BeginnerOrder({
  player,
  price,
  busy,
  onOrder,
  onAdvanced,
}: {
  player: Player;
  price: number;
  busy: boolean;
  onOrder: (body: Record<string, unknown>) => Promise<void>;
  onAdvanced: () => void;
}) {
  const quantity = walletQuantity(player.cash, price, 'long', 1, 5);
  const notional = value(quantity, fillPrice(price, 'buy'));
  const total = notional + fee(notional);
  const valid = quantity >= 10000 && total <= player.cash && !player.position;
  return (
    <section
      className="order-panel beginner-order"
      aria-labelledby="first-buy-title"
    >
      <small>START HERE · YOUR FIRST PRACTICE TRADE</small>
      <h2 id="first-buy-title">Buy Bitcoin</h2>
      <p>
        Buying means you own a little Bitcoin. If its price goes up, your
        Bitcoin is worth more. If it goes down, it is worth less.
      </p>
      <div className="first-trade-amount">
        <span>Your practice purchase</span>
        <strong>${(total / 100).toFixed(2)}</strong>
        <small>
          5% of your available wallet, including the buying fee. The rest stays
          in cash.
        </small>
      </div>
      <p>
        We filled in the amount for you. No borrowing, no leverage. This is a{' '}
        <b>spot buy</b>; betting on a rising price is also called going{' '}
        <b>long</b>.
      </p>
      <p className="first-trade-pointer">
        ↓ Click this button to make your first trade
      </p>
      <button
        id="first-trade-buy"
        className="primary buy-button tutorial-target"
        disabled={busy || !valid}
        onClick={() =>
          onOrder({
            action: 'buy',
            quantity,
            walletPercent: 5,
            side: 'long',
            leverage: 1,
            id: crypto.randomUUID(),
          })
        }
      >
        {busy ? 'PLACING YOUR PRACTICE TRADE…' : 'BUY BITCOIN · GO LONG'}
      </button>
      <p>
        Next: watch your profit or loss change, then sell to finish the trade.
        For practice XP, use at least $100 and watch for 12 seconds. A losing
        trade can count too.
      </p>
      {!valid && (
        <output>
          This wallet cannot place the suggested purchase. Open the full
          controls to choose an amount.
        </output>
      )}
      <button className="guide-link" onClick={onAdvanced}>
        Choose my own amount · full order controls
      </button>
    </section>
  );
}
