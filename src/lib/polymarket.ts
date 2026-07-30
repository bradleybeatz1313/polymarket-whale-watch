// ── Polymarket API helpers ──

const BASE = "https://data-api.polymarket.com";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36";

async function pmFetch(path: string, params: Record<string, string> = {}) {
  const url = new URL(path, BASE);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  url.searchParams.set("cb", Date.now().toString());

  const res = await fetch(url.toString(), {
    headers: { "User-Agent": UA },
    next: { revalidate: 0 },
  });

  if (!res.ok) {
    throw new Error(`Polymarket ${res.status}: ${url.pathname}`);
  }
  return res.json();
}

export async function fetchTrades(minUsd: number = 10000, limit: number = 50) {
  return pmFetch("/trades", {
    filterType: "CASH",
    filterAmount: minUsd.toString(),
    limit: limit.toString(),
    offset: "0",
  });
}

export async function fetchLeaderboard(
  window: string = "week",
  rankType: string = "pnl",
  limit: number = 20
) {
  return pmFetch("/v1/leaderboard", {
    window,
    rankType,
    limit: limit.toString(),
  });
}

export async function fetchPositions(wallet: string, limit: number = 15) {
  return pmFetch("/positions", {
    user: wallet,
    sortBy: "CURRENT",
    sortDirection: "DESC",
    limit: limit.toString(),
  });
}

export async function fetchHolders(conditionId: string, limit: number = 10) {
  return pmFetch("/holders", {
    market: conditionId,
    limit: limit.toString(),
  });
}
