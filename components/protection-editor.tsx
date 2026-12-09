'use client';
import { useState } from 'react';
import type { Player } from '../domain/trading';
import { plannedLoss } from '../domain/sizing';
export default function ProtectionEditor({
  player: p,
  price,
  busy,
  onSave,
}: {
  player: Player;
  price: number;
  busy: boolean;
  onSave: (b: Record<string, unknown>) => Promise<void>;
}) {
  const pos = p.position!;
  const [stop, setStop] = useState(
      pos.stopLoss ? String(pos.stopLoss / 100) : '',
    ),
    [target, setTarget] = useState(
      pos.takeProfit ? String(pos.takeProfit / 100) : '',
    );
  const sl = stop ? Math.round(Number(stop) * 100) : undefined,
    tp = target ? Math.round(Number(target) * 100) : undefined,
    short = pos.side === 'short';
  const valid =
    (!stop ||
      (sl !== undefined &&
        sl > 0 &&
        Number.isSafeInteger(sl) &&
        (short ? sl > price : sl < price))) &&
    (!target ||
      (tp !== undefined &&
        tp > 0 &&
        Number.isSafeInteger(tp) &&
        (short ? tp < price : tp > price)));
  const loss =
    sl && valid
      ? plannedLoss(pos.quantity, pos.entry, sl, pos.side || 'long')
      : 0;
  return (
    <section className="order-panel">
      <div className="section-label">MANAGE YOUR OPEN TRADE</div>
      <p className="order-help">
        A stop-loss closes at an unfavorable price. A take-profit closes at a
        favorable price. You can adjust both.
      </p>
      <label htmlFor="edit-stop">STOP-LOSS · PRICE IN USD</label>
      <input
        id="edit-stop"
        type="number"
        step=".01"
        value={stop}
        onChange={(e) => setStop(e.target.value)}
        placeholder="No stop-loss set"
      />
      <label htmlFor="edit-target">TAKE-PROFIT · PRICE IN USD</label>
      <input
        id="edit-target"
        type="number"
        step=".01"
        value={target}
        onChange={(e) => setTarget(e.target.value)}
        placeholder="Optional"
      />
      {sl && valid ? (
        <div className="risk-estimate">
          <b>Estimated total loss at this stop: ${(loss / 100).toFixed(2)}</b>
          <small>
            Includes estimated fees. A price jump can cause a larger loss.
          </small>
        </div>
      ) : null}
      {!valid && (
        <p className="error">
          {short
            ? 'Stop above current price; target below.'
            : 'Stop below current price; target above.'}
        </p>
      )}
      <button
        className="primary"
        disabled={busy || !valid}
        onClick={() =>
          onSave({
            action: 'protection',
            stopLoss: sl,
            takeProfit: tp,
            id: crypto.randomUUID(),
          })
        }
      >
        SAVE STOP / TARGET
      </button>
      <small className="execution-note">
        Clear a field and save to remove that exit. Active prices appear as
        lines on your chart.
      </small>
    </section>
  );
}
