'use client';
import BeginnerOrder, { needsFirstTradeGuide } from './beginner-order';
import { Slider } from './ui/slider';
import { walletQuantity, riskQuantity, plannedLoss } from '../domain/sizing';
import { useState } from 'react';
import type { Player } from '../domain/trading';
import { fee, value, fillPrice } from '../domain/trading';
import { levelOf } from '../domain/career';
export default function OrderTicket({
  player: p,
  price,
  busy,
  onOrder,
}: {
  player: Player;
  price: number;
  busy: boolean;
  onOrder: (body: Record<string, unknown>) => Promise<void>;
}) {
  const [fullControls, setFullControls] = useState(false),
    [qty, setQty] = useState('0.01'),
    [side, setSide] = useState<'long' | 'short'>('long'),
    [leverage, setLeverage] = useState(1),
    [plan, setPlan] = useState(''),
    [allocation, setAllocation] = useState<number | null>(null),
    [protectedTrade, setProtected] = useState(false),
    [stop, setStop] = useState(''),
    [target, setTarget] = useState(''),
    [risk, setRisk] = useState(1),
    [riskMode, setRiskMode] = useState(false);
  const level = levelOf(p),
    canShort = level >= 5 && p.completedLessons?.includes('shorts'),
    canLever =
      level >= 7 &&
      p.completedLessons?.includes('leverage') &&
      p.completedLessons?.includes('liquidation');
  const sl =
      protectedTrade && stop ? Math.round(Number(stop) * 100) : undefined,
    tp =
      protectedTrade && target ? Math.round(Number(target) * 100) : undefined;
  const validStops =
    !protectedTrade ||
    (sl !== undefined &&
      Number.isSafeInteger(sl) &&
      sl > 0 &&
      (side === 'long' ? sl < price : sl > price) &&
      (!target ||
        (tp !== undefined &&
          Number.isSafeInteger(tp) &&
          tp > 0 &&
          (side === 'long' ? tp > price : tp < price))));
  const q = riskMode
      ? riskQuantity(p.cash, price, side, leverage, sl || 0, risk)
      : allocation === null
        ? Math.round(Number(qty) * 1e8)
        : walletQuantity(p.cash, price, side, leverage, allocation),
    valid = Number.isSafeInteger(q) && q >= 10000 && q <= 1e8,
    entry = fillPrice(price, side === 'long' ? 'buy' : 'close'),
    n = valid ? value(q, entry) : 0,
    total = Math.ceil(n / leverage) + fee(n),
    loss = valid && sl && validStops ? plannedLoss(q, entry, sl, side) : 0;
  const money = (c: number) => '$' + (c / 100).toFixed(2),
    percent =
      allocation ??
      Math.min(100, Math.round((total / Math.max(1, p.cash)) * 100));
  const changeSide = (s: 'long' | 'short') => {
    setSide(s);
    setTarget('');
    if (protectedTrade)
      setStop(((price / 100) * (s === 'long' ? 0.98 : 1.02)).toFixed(2));
  };
  if (needsFirstTradeGuide(p) && !fullControls)
    return (
      <BeginnerOrder
        player={p}
        price={price}
        busy={busy}
        onOrder={onOrder}
        onAdvanced={() => setFullControls(true)}
      />
    );
  return (
    <section className="order-panel">
      {needsFirstTradeGuide(p) && (
        <button className="guide-link" onClick={() => setFullControls(false)}>
          Back to my first trade guide
        </button>
      )}
      <div className="section-label">
        NEW PRACTICE TRADE <span>BTC/USD</span>
      </div>
      <div className="side-switch">
        <button
          className={side === 'long' ? 'buy-side' : ''}
          onClick={() => changeSide('long')}
        >
          BUY / LONG
        </button>
        <button
          disabled={!canShort}
          className={side === 'short' ? 'buy-side' : ''}
          onClick={() => changeSide('short')}
        >
          SHORT {canShort ? '' : level >= 5 ? '· READ LESSON' : '· LVL 5'}
        </button>
      </div>
      <p className="order-help">
        {side === 'short'
          ? 'A short benefits when price falls. If price rises, you lose money.'
          : leverage === 1
            ? 'Buy BTC with practice money. If price rises, your BTC becomes worth more.'
            : 'Leverage makes the trade larger than the money set aside. Gains and losses act on the full trade value.'}
      </p>
      <div className="size-options">
        {[1, 2, 5].map((l) => (
          <button
            key={l}
            aria-pressed={leverage === l}
            disabled={l > 1 && (!canLever || (l === 5 && level < 12))}
            onClick={() => setLeverage(l)}
          >
            {l}×
            {l === 2 && !canLever
              ? ' · LVL 7'
              : l === 5 && level < 12
                ? ' · LVL 12'
                : ''}
          </button>
        ))}
      </div>
      <label htmlFor="quantity">HOW MUCH BTC?</label>
      <input
        id="quantity"
        type="number"
        min="0"
        max="1"
        step="0.0001"
        value={riskMode || allocation !== null ? (q / 1e8).toFixed(8) : qty}
        onChange={(e) => {
          setRiskMode(false);
          setAllocation(null);
          setQty(e.target.value);
        }}
      />
      <div className="wallet-allocation">
        <div className="allocation-label">
          <span id="wallet-label">SHARE OF AVAILABLE WALLET</span>
          <b>{percent}%</b>
        </div>
        <Slider
          aria-labelledby="wallet-label"
          min={0}
          max={100}
          step={1}
          value={[percent]}
          onValueChange={(v) => {
            setRiskMode(false);
            setAllocation(Array.isArray(v) ? v[0] : v);
          }}
        />
        <div className="allocation-ticks">
          {[0, 25, 50, 75, 100].map((v) => (
            <button
              key={v}
              onClick={() => {
                setRiskMode(false);
                setAllocation(v);
              }}
            >
              {v}%
            </button>
          ))}
        </div>
        <small className="execution-note">
          Available: {money(p.cash)}. Includes entry fees.{' '}
          {q === 1e8 ? 'The 1 BTC limit has been reached.' : ''}
        </small>
      </div>
      <div className="protection-box">
        <label className="risk-toggle">
          <input
            type="checkbox"
            checked={protectedTrade}
            onChange={(e) => {
              setProtected(e.target.checked);
              setRiskMode(false);
              if (e.target.checked && !stop)
                setStop(
                  ((price / 100) * (side === 'long' ? 0.98 : 1.02)).toFixed(2),
                );
            }}
          />{' '}
          Close automatically with a stop-loss
        </label>
        <p>
          A stop-loss closes your trade if price moves against you. You choose
          the trigger price.
        </p>
        {protectedTrade && (
          <>
            <label htmlFor="stop-price">STOP-LOSS · PRICE IN USD</label>
            <input
              id="stop-price"
              type="number"
              min=".01"
              step=".01"
              value={stop}
              onChange={(e) => setStop(e.target.value)}
            />
            <small>
              {side === 'long'
                ? 'Below the current BTC price.'
                : 'Above the current BTC price.'}
            </small>
            <label htmlFor="risk-percent">
              HOW MUCH OF YOUR ACCOUNT WILL YOU RISK?
            </label>
            <div className="size-options">
              {[0.5, 1, 2].map((v) => (
                <button
                  key={v}
                  aria-pressed={riskMode && risk === v}
                  onClick={() => {
                    setRisk(v);
                    setRiskMode(true);
                    setAllocation(null);
                  }}
                >
                  {v}%
                </button>
              ))}
            </div>
            <input
              id="risk-percent"
              type="number"
              min=".1"
              max="5"
              step=".1"
              value={risk}
              onChange={(e) => {
                setRisk(Number(e.target.value));
                setRiskMode(true);
                setAllocation(null);
              }}
            />
            <p>
              {riskMode
                ? `We adjust your BTC amount for about ${money((p.cash * risk) / 100)} planned loss, including estimated costs.`
                : 'Choose a risk budget above, such as 1%. The game calculates how much BTC fits your stop.'}
            </p>
            <small>
              1% of $10,000 = $100 planned loss. This is different from using 1%
              of your money to buy BTC.
            </small>
            <label htmlFor="profit-price">
              TAKE-PROFIT · PRICE IN USD (OPTIONAL)
            </label>
            <input
              id="profit-price"
              type="number"
              min=".01"
              step=".01"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              placeholder="Optional"
            />
            <small>
              Take-profit: close automatically at this favorable price.
            </small>
            {!validStops && (
              <p className="error">
                Check your prices: put the stop on the losing side and the
                target on the winning side of the current price.
              </p>
            )}
            <div className="risk-estimate">
              <b>At the stop: about {money(loss)} loss</b>
              <span>
                {((loss / Math.max(1, p.cash)) * 100).toFixed(2)}% of your
                account
              </span>
            </div>
            <small>
              This is an estimate. A jump past your stop can cause a larger
              loss. The stop is not a guaranteed fill price.
            </small>
          </>
        )}
      </div>
      <div className="order-summary">
        <div>
          <span>Full BTC trade value</span>
          <b>{money(n)}</b>
        </div>
        <div>
          <span>Money set aside</span>
          <b>{money(Math.ceil(n / leverage))}</b>
        </div>
        <div>
          <span>Entry fee</span>
          <b>{money(fee(n))}</b>
        </div>
        <div>
          <span>Total needed</span>
          <b>{money(total)}</b>
        </div>
      </div>
      <details className="optional-journal">
        <summary>Add a note (optional)</summary>
        <label htmlFor="trade-plan">Why are you opening this trade?</label>
        <textarea
          id="trade-plan"
          maxLength={280}
          value={plan}
          onChange={(e) => setPlan(e.target.value)}
          placeholder="For example: price is bouncing at my support area."
        />
      </details>
      <button
        id="first-trade-buy"
        className={
          needsFirstTradeGuide(p)
            ? 'primary buy-button tutorial-target'
            : 'primary buy-button'
        }
        disabled={
          busy ||
          !!p.position ||
          !valid ||
          !validStops ||
          total > p.cash ||
          (riskMode && (!Number.isFinite(risk) || risk < 0.1 || risk > 5))
        }
        onClick={() =>
          onOrder({
            action: 'buy',
            quantity: q,
            ...(riskMode
              ? { riskPercent: risk }
              : allocation === null
                ? {}
                : { walletPercent: allocation }),
            side,
            leverage,
            plan,
            ...(protectedTrade ? { stopLoss: sl, takeProfit: tp } : {}),
            id: crypto.randomUUID(),
          })
        }
      >
        {p.position
          ? 'YOU ALREADY HAVE AN OPEN TRADE'
          : `OPEN ${side.toUpperCase()} · ${leverage}×`}
      </button>
      <small className="execution-note">
        Each fill: 0.05% fee and 0.02% execution adjustment. All money is
        virtual.
      </small>
    </section>
  );
}
