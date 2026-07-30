// ── Polymarket API types (data-api.polymarket.com) ──

// Actual shape of /trades — note: NOT snake_case, size/price are numbers,
// timestamp is unix seconds, wallet field is proxyWallet (no "owner"/"trader").
export interface RawTrade {
  proxyWallet: string;
  side: "BUY" | "SELL";
  asset: string;
  conditionId: string;
  size: number;
  price: number;
  timestamp: number; // unix seconds
  title: string;
  slug: string;
  icon?: string;
  eventSlug?: string;
  outcome: string;
  outcomeIndex: number;
  name?: string;
  pseudonym?: string;
  bio?: string;
  profileImage?: string;
  profileImageOptimized?: string;
  transactionHash: string;
}

export interface Trade {
  id: string;
  side: "BUY" | "SELL";
  size: number;
  price: number;
  usd: number;
  matchTime: string; // ISO string
  outcome: string;
  outcomeIndex: number;
  marketTitle: string;
  marketSlug: string;
  eventSlug: string;
  traderName: string;
  traderWallet: string;
  proxyWallet: string;
  conditionId: string;
}

// Actual shape of /v1/leaderboard
export interface RawLeaderboardEntry {
  rank: string;
  proxyWallet: string;
  userName?: string;
  xUsername?: string;
  verifiedBadge?: boolean;
  vol: number;
  pnl: number;
  profileImage?: string;
}

export interface LeaderboardEntry {
  rank: number;
  name: string;
  proxyWallet: string;
  profileImage?: string;
  pnl: number;
  volume: number;
}

export interface Position {
  asset: string;
  conditionId: string;
  title: string;
  outcome: string;
  size: number;
  avgPrice: number;
  curPrice: number;
  currentValue: number;
  cashPnl: number;
  percentPnl: number;
  slug: string;
  endDate?: string;
}

export interface Holder {
  proxyWallet: string;
  name?: string;
  pseudonym?: string;
  amount: number;
}

// One market+outcome accumulation cluster — the copy-trading signal unit.
// Distinct from the old "whole market net flow" model: this tracks whether
// MANY DIFFERENT WHALES are independently buying the SAME side of the SAME
// outcome, which is the actual copy-trading tell.
export interface HotMarket {
  marketTitle: string;
  marketSlug: string;
  eventSlug: string;
  conditionId: string;
  outcome: string;
  buyVolume: number;
  sellVolume: number;
  totalVolume: number;
  buyerCount: number; // distinct wallets that BOUGHT this outcome
  sellerCount: number;
  tradeCount: number;
  avgBuyPrice: number; // size-weighted average entry price of buyers
  latestBuyPrice: number;
  pctBuyPressure: number; // buyVolume / totalVolume * 100
  isCopySignal: boolean; // buyerCount >= 3 AND pctBuyPressure >= 70
  latestTime: string;
  endDate?: string;
}

export interface EventInfo {
  slug: string;
  endDate?: string;
  startDate?: string;
}
