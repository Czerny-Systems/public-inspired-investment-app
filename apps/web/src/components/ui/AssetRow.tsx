// Purpose: tappable asset row (avatar, name, sparkline, price) shared by
// Home, Discover, Watchlists, and related-assets.
import type { Asset } from "../../types";
import { money, pct } from "../../utils/format";
import { KIND_LABELS } from "../../utils/catalog";
import { Avatar } from "./Avatar";
import { Sparkline } from "../charts/Sparkline";
export function AssetRow({ asset, onOpen, trailing }: {
  asset: Asset; onOpen: (symbol: string) => void; trailing?: React.ReactNode;
}) {
  const up = asset.dayChangePct >= 0;
  return (
    <div style={{ display: "flex", alignItems: "center" }}>
      <button type="button" className="row" style={{ flex: 1 }}
        aria-label={`${asset.name} (${asset.symbol}), simulated price ${money(asset.price)}, ${pct(asset.dayChangePct)} today`}
        onClick={() => onOpen(asset.symbol)}>
        <Avatar name={asset.symbol} />
        <span className="row-main"><strong>{asset.symbol}</strong>
          <small>{asset.name} · {KIND_LABELS[asset.kind]} · simulated</small></span>
        <Sparkline points={asset.history} up={up} />
        <span className="row-price"><strong>{money(asset.price)}</strong>
          <small className={up ? "up" : "down"}>{up ? "▲" : "▼"} {pct(asset.dayChangePct)}</small></span>
      </button>
      {trailing}
    </div>
  );
}
