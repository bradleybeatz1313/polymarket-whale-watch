// ── Polymarket API types ──

export interface RawTrade {
  id: string;
  taker_order_id: string;
  market: string;
  asset_id: string;
  side: "BUY" | "SELL";
  size: string;
  price: string;
  status: string;
  match_time: string;
  outcome: string;
  bucket_index: string;
  title: string;
  slug: string;
  icon: string;
  owner: string;
  transaction_hash: string;
  maker_address: string;
  trader: string;
  name?: string;
  pseudonym?: string;
  proxyWallet?: string;
}

export interface Trade {
  id: string;
  side: "BUY" | "SELL";
  size: number;
  price: number;
  usd: number;
  matchTime: string;
  outcome: string;
  marketTitle: string;
  marketSlug: string;
  traderName: string;
  traderWallet: string;
  proxyWallet: string;
  conditionId: string;
}

export interface LeaderboardEntry {
  rank: number;
  name: string;
  pseudonym: string;
  proxyWallet: string;
  profileImage?: string;
  pnl: number;
  volume: number;
  numTrades: number;
  markets: number;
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
}

export interface Holder {
  address: string;
  name?: string;
  pseudonym?: string;
  proxyWallet?: string;
  amount: number;
  value: number;
}

export interface HotMarket {
  marketTitle: string;
  marketSlug: string;
  conditionId: string;
  totalVolume: number;
  buyVolume: number;
  sellVolume: number;
  netFlow: number;
  whaleCount: number;
  tradeCount: number;
  pctOneSided: number;
  isHerdSignal: boolean;
  direction: "BUY" | "SELL";
  latestTime: string;
}
