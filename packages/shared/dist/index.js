// Purpose: shared simulated-market contracts used by the web app and
// mirrored by the C# API DTOs (apps/api/Northstar.Api/Dtos/Dtos.cs).
// All companies, prices, posts, and balances are sample data practice
// data. Nothing here connects to a real broker or real money.
export const API_BASE_PATH = "/api/v1";
export const SIMULATED_MODE = "simulated";
/** Practice guardrails mirrored from SimulationOptions defaults. */
export const SIMULATION_LIMITS = {
    maxOrderUsd: 100_000,
    minOrderUsd: 1,
    startingCashUsd: 1_250,
};
export const ASSET_KINDS = ["stock", "etf", "crypto", "bond"];
export const ORDER_SIDES = ["buy", "sell"];
export const HISTORY_RANGES = ["1W", "1M", "3M", "ALL"];
export const SEARCH_SORTS = [
    "symbol", "name", "price-asc", "price-desc", "change-desc", "change-asc",
];
export const RECURRING_FREQUENCIES = ["daily", "weekly", "biweekly", "monthly"];
export const ALERT_CONDITIONS = ["above", "below"];
export const RISK_TOLERANCES = ["conservative", "moderate", "growth", "aggressive"];
