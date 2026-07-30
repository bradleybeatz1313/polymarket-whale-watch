import { Trade, RawTrade, HotMarket } from "./types";

export function parseTrade(raw: RawTrade): Trade {
  const size = parseFloat(raw.size || "0");
  const price = parseFloat(raw.price || "0");
  const name = raw.name && !raw.name.startsWith("0x")
    ? raw.name
    : raw.pseudonym || raw.owner?.slice(0, 10) || "Anon";

  return {
    id: raw.id,
    side: raw.side,
    size,
    price,
    usd: size * price,
    matchTime: raw.match_time,
    outcome: raw.outcome || "—",
    marketTitle: raw.title || "Unknown Market",
    marketSlug: raw.slug || "",
    traderName: name,
    traderWallet: raw.owner || raw.trader || "",
    proxyWallet: raw.proxyWallet || raw.owner || raw.trader || "",
    conditionId: raw.market || "",
  };
}

export function buildHotMarkets(trades: Trade[]): HotMarket[] {
  const byMarket = new Map<string, Trade[]>();
  for (const t of trades) {
    const key = t.marketTitle;
    if (!byMarket.has(key)) byMarket.set(key, []);
    byMarket.get(key)!.push(t);
  }

  const markets: HotMarket[] = [];
  for (const [title, group] of byMarket) {
    const buyVol = group.filter(t => t.side === "BUY").reduce((s, t) => s + t.usd, 0);
    const sellVol = group.filter(t => t.side === "SELL").reduce((s, t) => s + t.usd, 0);
    const total = buyVol + sellVol;
    const wallets = new Set(group.map(t => t.traderWallet));
    const dominantSide = buyVol >= sellVol ? "BUY" : "SELL";
    const dominantVol = Math.max(buyVol, sellVol);
    const pct = total > 0 ? (dominantVol / total) * 100 : 0;

    markets.push({
      marketTitle: title,
      marketSlug: group[0].marketSlug,
      conditionId: group[0].conditionId,
      totalVolume: total,
      buyVolume: buyVol,
      sellVolume: sellVol,
      netFlow: buyVol - sellVol,
      whaleCount: wallets.size,
      tradeCount: group.length,
      pctOneSided: pct,
      isHerdSignal: wallets.size >= 3 && pct >= 80,
      direction: dominantSide as "BUY" | "SELL",
      latestTime: group.sort((a, b) =>
        new Date(b.matchTime).getTime() - new Date(a.matchTime).getTime()
      )[0].matchTime,
    });
  }

  return markets.sort((a, b) => b.totalVolume - a.totalVolume);
}

export function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function fmtUsd(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(1)}K`;
  return `$${n.toFixed(0)}`;
}

/** Color for an outcome label: Yes=green, No=red, other=purple */
export function outcomeColor(outcome: string): { bg: string; fg: string } {
  const o = (outcome || "").trim().toLowerCase();
  if (o === "yes") return { bg: "#3fb95020", fg: "#3fb950" };
  if (o === "no") return { bg: "#f8514920", fg: "#f85149" };
  return { bg: "#bc8cff20", fg: "#bc8cff" };
}

export function fmtPct(n: number): string {
  return `${n >= 0 ? "+" : ""}${n.toFixed(1)}%`;
}
