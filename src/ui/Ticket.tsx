import { useEffect, useMemo, useRef, useState } from 'react';
import { dutchError } from '../copy';
import { orderPreview, type OrderInput } from '../engine/session';
import { plannedLoss, riskQuantity, walletQuantity } from '../engine/sizing';
import type { Side } from '../engine/trading';
import { dollarsToCents, formatBtc, formatUsd, parseBtc } from '../format';
import type { RiskPercent } from '../engine/replay';

export type TicketDraft = {
  side: Side;
  kind: 'market' | 'limit';
  stop?: number;
  target?: number;
  limit?: number;
};

export function OrderTicket({
  cash,
  mid,
  allowShort = true,
  allowLeverage = true,
  allowLimit = true,
  maxLeverage = 5,
  shortLockLabel,
  limitLockLabel,
  lockedSide,
  requireStop = false,
  requireTarget = false,
  presetStop,
  lockStop = false,
  presetRisk,
  riskOnly = false,
  pinned,
  submitLabel,
  disabled = false,
  onDraft,
  onSubmit,
}: {
  cash: number;
  mid: number;
  allowShort?: boolean;
  allowLeverage?: boolean;
  allowLimit?: boolean;
  maxLeverage?: 1 | 2 | 5;
  shortLockLabel?: string;
  limitLockLabel?: string;
  lockedSide?: Side;
  requireStop?: boolean;
  requireTarget?: boolean;
  presetStop?: number;
  lockStop?: boolean;
  presetRisk?: RiskPercent;
  riskOnly?: boolean;
  pinned?: { nonce: number; stop?: number; target?: number };
  submitLabel: string;
  disabled?: boolean;
  onDraft?: (draft: TicketDraft) => void;
  onSubmit: (
    order: OrderInput & { kind: 'market' | 'limit'; riskPercent: RiskPercent; sizedByRisk: boolean },
  ) => void;
}) {
  const [side, setSide] = useState<Side>(lockedSide ?? 'long');
  const [kind, setKind] = useState<'market' | 'limit'>('market');
  const [limitText, setLimitText] = useState('');
  const [stopText, setStopText] = useState(presetStop ? (presetStop / 100).toFixed(2) : '');
  const [targetText, setTargetText] = useState('');
  const [qtyText, setQtyText] = useState('0.01');
  const [sizeMode, setSizeMode] = useState<'qty' | 'wallet' | 'risk'>(
    riskOnly || presetStop || presetRisk ? 'risk' : 'qty',
  );
  const [walletPct, setWalletPct] = useState(10);
  const [riskPercent, setRiskPercent] = useState<RiskPercent>(presetRisk ?? 1);
  const [leverage, setLeverage] = useState<1 | 2 | 5>(1);
  const [plan, setPlan] = useState('');

  useEffect(() => {
    if (!pinned) return;
    if (pinned.stop) setStopText((pinned.stop / 100).toFixed(2));
    if (pinned.target) setTargetText((pinned.target / 100).toFixed(2));
  }, [pinned]);

  useEffect(() => {
    if (!allowLimit && kind === 'limit') setKind('market');
  }, [allowLimit, kind]);

  useEffect(() => {
    if (leverage > maxLeverage) setLeverage(1);
  }, [leverage, maxLeverage]);

  const stopCents = dollarsToCents(stopText);
  const targetCents = dollarsToCents(targetText);
  const limitCents = dollarsToCents(limitText);
  const reference = kind === 'limit' && limitCents ? limitCents : mid;
  const activeSide = lockedSide ?? side;
  const quantity =
    sizeMode === 'risk'
      ? riskQuantity(cash, reference, activeSide, leverage, stopCents ?? 0, riskPercent)
      : sizeMode === 'wallet'
        ? walletQuantity(cash, reference, activeSide, leverage, walletPct)
        : parseBtc(qtyText);

  const draftRef = useRef(onDraft);
  draftRef.current = onDraft;
  useEffect(() => {
    draftRef.current?.({
      side: activeSide,
      kind,
      stop: stopCents ?? undefined,
      target: targetCents ?? undefined,
      limit: limitCents ?? undefined,
    });
  }, [activeSide, kind, stopCents, targetCents, limitCents]);

  const message = useMemo(() => {
    if (requireStop && !stopCents) return 'Vul een stop in.';
    if (requireTarget && !targetCents) return 'Vul een target in.';
    if (kind === 'limit' && !limitCents) return 'Vul een limit in.';
    if (stopCents && activeSide === 'long' && stopCents >= reference) return 'De stop moet onder de entry.';
    if (stopCents && activeSide === 'short' && stopCents <= reference) return 'De stop moet boven de entry.';
    if (targetCents && activeSide === 'long' && targetCents <= reference) return 'De target moet boven de entry.';
    if (targetCents && activeSide === 'short' && targetCents >= reference) return 'De target moet onder de entry.';
    if (quantity < 10_000) return 'De size is te klein. Kies een ruimere stop of meer risk.';
    return null;
  }, [requireStop, requireTarget, stopCents, targetCents, kind, limitCents, activeSide, reference, quantity]);

  let preview: ReturnType<typeof orderPreview> | null = null;
  let previewError: string | null = null;
  if (!message) {
    try {
      preview = orderPreview(
        cash,
        {
          id: 'preview',
          side: activeSide,
          quantity,
          leverage,
          stopLoss: stopCents ?? undefined,
          takeProfit: targetCents ?? undefined,
        },
        reference,
      );
    } catch (error) {
      previewError = dutchError(error);
    }
  }
  const loss =
    preview && stopCents ? plannedLoss(quantity, preview.entry, stopCents, activeSide) : 0;

  return (
    <form
      className="ticket"
      onSubmit={(event) => {
        event.preventDefault();
        if (message || previewError || !preview) return;
        onSubmit({
          id: `ord-${Date.now()}`,
          side: activeSide,
          kind,
          quantity,
          leverage,
          limit: limitCents ?? undefined,
          stopLoss: stopCents ?? undefined,
          takeProfit: targetCents ?? undefined,
          plan,
          riskPercent,
          sizedByRisk: sizeMode === 'risk',
        });
      }}
    >
      <div className="side-switch">
        <button
          type="button"
          className="long"
          aria-pressed={activeSide === 'long'}
          disabled={lockedSide === 'short'}
          onClick={() => setSide('long')}
        >
          Long
        </button>
        <button
          type="button"
          className="short"
          aria-pressed={activeSide === 'short'}
          disabled={!allowShort || lockedSide === 'long'}
          onClick={() => setSide('short')}
        >
          {shortLockLabel && !allowShort ? `Short · ${shortLockLabel}` : 'Short'}
        </button>
      </div>
      <p className="hint">
        {activeSide === 'short'
          ? 'Een short wint als de prijs daalt. De stop hoort erboven.'
          : 'Een long wint als de prijs stijgt. De stop hoort eronder.'}
      </p>
      <fieldset className="choices">
        <legend>Order</legend>
        <label>
          <input type="radio" name="kind" checked={kind === 'market'} onChange={() => setKind('market')} />
          Market
        </label>
        <label>
          <input
            type="radio"
            name="kind"
            checked={kind === 'limit'}
            disabled={!allowLimit}
            onChange={() => setKind('limit')}
          />
          Limit{!allowLimit && limitLockLabel ? ` · ${limitLockLabel}` : ''}
        </label>
      </fieldset>
      {kind === 'limit' && (
        <label className="field">
          Limit
          <input aria-label="Limit" inputMode="decimal" value={limitText} onChange={(event) => setLimitText(event.target.value)} />
        </label>
      )}
      {allowLeverage && (
        <fieldset className="choices">
          <legend>Leverage</legend>
          {([1, 2, 5] as const).map((value) => {
            const locked = value > maxLeverage;
            const lockLabel = value === 5 ? 'level 12' : value === 2 ? 'level 7' : '';
            return (
              <label key={value}>
                <input
                  type="radio"
                  name="leverage"
                  checked={leverage === value}
                  disabled={locked}
                  onChange={() => setLeverage(value)}
                />
                {value}×{locked ? ` · ${lockLabel}` : ''}
              </label>
            );
          })}
        </fieldset>
      )}
      {!riskOnly && (
        <>
          <label className="field">
            Quantity (BTC)
            <input
              aria-label="Quantity"
              inputMode="decimal"
              value={sizeMode === 'qty' ? qtyText : (quantity / 1e8).toFixed(5)}
              onChange={(event) => {
                setSizeMode('qty');
                setQtyText(event.target.value);
              }}
            />
          </label>
          <fieldset className="choices">
            <legend>Wallet %</legend>
            {[10, 25, 50].map((value) => (
              <label key={value}>
                <input
                  type="radio"
                  name="wallet"
                  checked={sizeMode === 'wallet' && walletPct === value}
                  onChange={() => {
                    setSizeMode('wallet');
                    setWalletPct(value);
                  }}
                />
                {value}%
              </label>
            ))}
          </fieldset>
        </>
      )}
      {riskOnly && <p className="hint">Size volgt uit het risk percentage en de stop, inclusief fees.</p>}
      <fieldset className="choices">
        <legend>Risk</legend>
        {([0.5, 1, 2] as const).map((value) => (
          <label key={value}>
            <input
              type="radio"
              name="risk"
              checked={sizeMode === 'risk' && riskPercent === value}
              onChange={() => {
                setSizeMode('risk');
                setRiskPercent(value);
              }}
            />
            {value}%
          </label>
        ))}
      </fieldset>
      <label className="field">
        Stop
        <input
          aria-label="Stop"
          inputMode="decimal"
          readOnly={lockStop}
          value={stopText}
          onChange={(event) => setStopText(event.target.value)}
        />
      </label>
      <label className="field">
        Target
        <input
          aria-label="Target"
          inputMode="decimal"
          value={targetText}
          onChange={(event) => setTargetText(event.target.value)}
        />
      </label>
      <label className="field">
        Journal
        <textarea maxLength={280} value={plan} onChange={(event) => setPlan(event.target.value)} rows={2} />
      </label>
      <p className="meta" data-testid="size">
        Size {formatBtc(quantity)}
        {loss > 0 ? ` · 1R ${formatUsd(loss)}` : ''}
      </p>
      {preview && (
        <ul className="quote">
          <li>Entry {formatUsd(preview.entry)}</li>
          <li>Fee {formatUsd(preview.fee)}</li>
          <li>Margin {formatUsd(preview.margin)}</li>
          <li>Liquidation {preview.liquidation ? formatUsd(preview.liquidation) : '—'}</li>
        </ul>
      )}
      <p className="hint">Elke fill: fee 0,05% en spread 0,02% tegen je. Isolated margin, maintenance 5%.</p>
      {(message || previewError) && <p className="hint">{message || previewError}</p>}
      <button type="submit" disabled={disabled || Boolean(message || previewError)}>
        {submitLabel}
      </button>
    </form>
  );
}

export function ProtectionEditor({
  stopText,
  targetText,
  onStop,
  onTarget,
  error,
}: {
  stopText: string;
  targetText: string;
  onStop: (text: string) => void;
  onTarget: (text: string) => void;
  error?: string | null;
}) {
  return (
    <div className="ticket">
      <p className="hint">Sleep de stop of target op de grafiek, of typ de prijs.</p>
      <label className="field">
        Stop
        <input aria-label="Stop" inputMode="decimal" value={stopText} onChange={(event) => onStop(event.target.value)} />
      </label>
      <label className="field">
        Target
        <input aria-label="Target" inputMode="decimal" value={targetText} onChange={(event) => onTarget(event.target.value)} />
      </label>
      {error && <p className="hint">{error}</p>}
    </div>
  );
}
