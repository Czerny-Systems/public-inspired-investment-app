// Purpose: deterministic simulated market data for offline/demo mode.
// Every price here is invented for practice. It is NOT real market data,
// and the UI labels it "Simulated" everywhere it appears. The C# API
// seeds the same catalog server-side and is the source of truth when up.
import type { Asset, Portfolio } from "../../../packages/shared/src/index";

function series(start: number, drift: number, points = 40): number[] {
  // Deterministic pseudo-random walk so demos and screenshots are stable.
  const out: number[] = [];
  let value = start;
  let seed = Math.round(start * 100) % 997;
  for (let i = 0; i < points; i++) {
    seed = (seed * 37 + 11) % 997;
    const wave = ((seed % 21) - 10) / 1000;
    value = Math.max(1, value * (1 + drift + wave));
    out.push(Math.round(value * 100) / 100);
  }
  return out;
}

function asset(
  symbol: string, name: string, kind: Asset["kind"],
  start: number, drift: number, blurb: string,
): Asset {
  const history = series(start, drift);
  const price = history[history.length - 1];
  const prev = history[history.length - 2];
  return {
    symbol, name, kind, price, history, blurb,
    dayChangePct: Math.round(((price - prev) / prev) * 10000) / 100,
  };
}

export const SIMULATED_ASSETS: Asset[] = [
  asset("NOVA", "Nova Semiconductor", "stock", 118, 0.004, "Fictional chip designer used for practice orders."),
  asset("ATLS", "Atlas Cloud Systems", "stock", 84, 0.002, "Fictional cloud infrastructure company."),
  asset("GRDN", "Garden Grocers", "stock", 46, 0.001, "Fictional regional grocery chain."),
  asset("SOLR", "Solara Energy", "stock", 62, -0.001, "Fictional solar installer and battery maker."),
  asset("ORBT", "Orbital Dynamics", "stock", 210, 0.003, "Fictional satellite and launch services firm."),
  asset("BNDX", "Northstar Bond Index", "bond", 98, 0.0002, "Simulated broad bond index fund."),
  asset("MKTX", "Northstar Total Market", "etf", 240, 0.0015, "Simulated total-market index ETF."),
  asset("DIVX", "Northstar Dividend", "etf", 76, 0.0008, "Simulated dividend-focused ETF."),
  asset("COIN", "Comet Coin", "crypto", 3200, 0.006, "Fictional crypto asset, simulated prices only."),
  asset("WAVE", "Wavefront Health", "stock", 54, -0.002, "Fictional digital health platform."),
];

export const DEMO_PORTFOLIO: Portfolio = {
  cash: 1250.0,
  holdings: [
    { symbol: "MKTX", shares: 4.25, averageCost: 221.4 },
    { symbol: "NOVA", shares: 6.5, averageCost: 104.2 },
    { symbol: "BNDX", shares: 8, averageCost: 97.1 },
    { symbol: "DIVX", shares: 3.75, averageCost: 71.9 },
  ],
};

export const DEMO_WATCHLIST = ["ORBT", "SOLR", "COIN", "ATLS"];

export const FEED = [
  { author: "Practice feed", time: "Simulated", text: "Fractional shares let you start with any dollar amount. In this practice app every order is simulated and validated by the backend before it fills." },
  { author: "Northstar notes", time: "Simulated", text: "Allocation matters more than picking winners. Check the Portfolio tab to see how cash, stocks, ETFs, and bonds balance each other." },
  { author: "Practice feed", time: "Simulated", text: "A watchlist is a decision queue, not a shopping cart. Star an asset, write down why, and revisit it with fresh eyes." },
];
