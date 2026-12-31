// Purpose: shared simulated-market types used by the web app and mirrored
// by the C# API contracts. All prices are simulated practice data.

export interface Asset {
  symbol: string;
  name: string;
  kind: "stock" | "etf" | "crypto" | "bond";
  price: number; // simulated price in USD
  dayChangePct: number; // simulated
  history: number[]; // simulated closing prices, oldest first
  blurb: string;
}

export interface Holding {
  symbol: string;
  shares: number;
  averageCost: number;
}

export interface Portfolio {
  cash: number;
  holdings: Holding[];
}

export interface OrderRequest {
  symbol: string;
  side: "buy" | "sell";
  amountUsd: number;
  idempotencyKey: string;
}

export interface OrderResult {
  orderId: string;
  symbol: string;
  side: "buy" | "sell";
  amountUsd: number;
  shares: number;
  price: number;
  status: "filled-simulated";
  idempotencyKey: string;
}
