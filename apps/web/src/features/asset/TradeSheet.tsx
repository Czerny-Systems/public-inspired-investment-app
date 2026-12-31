// Purpose: two-step simulated trade sheet — amount entry with validation,
// then an explicit review/confirm step before any fill is recorded.
import { useMemo, useState } from "react";
import { useApp } from "../../state/AppContext";
import { Sheet } from "../../components/ui/Sheet";
import { GlassButton } from "../../components/ui/GlassButton";
import { Tabs } from "../../components/ui/Tabs";
import { money, parseAmount, sharesFmt } from "../../utils/format";
import { estimatedShares, validateOrder } from "../../utils/math";
import type { Asset, Side } from "../../types";

export function TradeSheet({ asset, initialSide, onClose }: {
  asset: Asset; initialSide: Side; onClose: () => void;
}) {
  const { portfolio, placeOrder, toast, profile } = useApp();
  const [side, setSide] = useState<Side>(initialSide);
  const [raw, setRaw] = useState(String(profile.preferences.investing.defaultOrderAmount));
  const [step, setStep] = useState<1 | 2>(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const amount = parseAmount(raw);
  const held = portfolio.holdings.find((h) => h.symbol === asset.symbol);
  const heldValue = held ? held.shares * asset.price : 0;
  const validation = useMemo(() => validateOrder(side, amount, portfolio, asset), [side, amount, portfolio, asset]);
  const shares = estimatedShares(amount, asset.price);

  const confirm = async () => {
    setBusy(true); setError(null);
    try {
      const record = await placeOrder(asset, side, amount);
      toast("Simulated order filled",
        `${side === "buy" ? "Bought" : "Sold"} ${sharesFmt(record.shares)} ${asset.symbol} · ${money(record.amountUsd)} · ${record.source === "api" ? "practice API" : "demo data"}`);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "The simulated order could not be placed.");
      setBusy(false);
    }
  };
  return (
    <Sheet title={`${side === "buy" ? "Buy" : "Sell"} ${asset.symbol} (simulated)`} onClose={onClose}>
      <Tabs label="Order side" value={side} onChange={(s) => { setSide(s); setStep(1); setError(null); }}
        tabs={[{ id: "buy", label: "Buy" }, { id: "sell", label: "Sell" }]} />
      <p className="muted small" style={{ marginTop: ".8rem" }}>
        {asset.name} · simulated price {money(asset.price)} ·{" "}
        {side === "buy" ? `${money(portfolio.cash)} simulated cash available`
          : `you hold ${held ? sharesFmt(held.shares) : "0"} shares (${money(heldValue)})`}
      </p>
      {step === 1 ? <>
        <div className="field">
          <label htmlFor="trade-amount">Amount in USD (simulated)</label>
          <input id="trade-amount" className="input amount-input" inputMode="decimal" autoComplete="off"
            data-autofocus value={raw} aria-invalid={!validation.ok && raw !== ""}
            aria-describedby="trade-estimate trade-error"
            onChange={(e) => { setRaw(e.target.value); setError(null); }} />
        </div>
        <div className="quick-row" role="group" aria-label="Quick amounts">
          {[10, 25, 50, 100].map((v) => (
            <button key={v} type="button" className="chip" aria-pressed={amount === v}
              onClick={() => setRaw(String(v))}>${v}</button>
          ))}
          {side === "sell" && heldValue > 0 && (
            <button type="button" className="chip" onClick={() => setRaw(heldValue.toFixed(2))}>Sell all</button>
          )}
        </div>
        <p id="trade-estimate" className="muted" aria-live="polite">
          {Number.isFinite(amount) && amount > 0
            ? `≈ ${sharesFmt(shares)} shares at the simulated price. Fractional shares are fine.`
            : "Enter an amount to see the estimated shares."}
        </p>
        {(!validation.ok && raw !== "") || error
          ? <p id="trade-error" role="alert" className="down">{error ?? (!validation.ok ? validation.error : "")}</p> : null}
        {profile.preferences.investing.confirmBeforeTrade ? <>
          <GlassButton block variant={side === "buy" ? "buy" : "sell"} disabled={!validation.ok}
            onClick={() => setStep(2)}>Review simulated {side}</GlassButton>
          <p className="small muted" style={{ textAlign: "center" }}>Step 1 of 2 · nothing is placed yet.</p>
        </> : <>
          <GlassButton block variant={side === "buy" ? "buy" : "sell"} disabled={!validation.ok || busy}
            onClick={confirm}>{busy ? "Placing…" : `Confirm simulated ${side}`}</GlassButton>
          <p className="small muted" style={{ textAlign: "center" }}>
            Two-step review is off in Profile settings. This places the simulated order now.</p>
        </>}
      </> : <>
        <h3 style={{ marginTop: "1rem" }}>Review before you confirm</h3>
        <dl>
          <div className="kv"><dt>Action</dt><dd>{side === "buy" ? "Buy" : "Sell"} {asset.symbol} (simulated)</dd></div>
          <div className="kv"><dt>Amount</dt><dd>{money(amount)}</dd></div>
          <div className="kv"><dt>Estimated shares</dt><dd>{sharesFmt(shares)}</dd></div>
          <div className="kv"><dt>Simulated price</dt><dd>{money(asset.price)}</dd></div>
          <div className="kv"><dt>Cash after</dt><dd>{money(side === "buy" ? portfolio.cash - amount : portfolio.cash + amount)}</dd></div>
          <div className="kv"><dt>Real money</dt><dd>None. Practice only.</dd></div>
        </dl>
        {error && <p role="alert" className="down">{error}</p>}
        <div style={{ display: "flex", gap: ".6rem", marginTop: "1rem" }}>
          <GlassButton block onClick={() => setStep(1)} disabled={busy}>Back</GlassButton>
          <GlassButton block variant={side === "buy" ? "buy" : "sell"} onClick={confirm} disabled={busy}>
            {busy ? "Placing…" : `Confirm simulated ${side}`}</GlassButton>
        </div>
        <p className="small muted" style={{ textAlign: "center" }}>
          Step 2 of 2 · sent with an idempotency key so a retry cannot double-fill.</p>
      </>}
    </Sheet>
  );
}
