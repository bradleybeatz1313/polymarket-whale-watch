import { Trade, RawTrade, HotMarket } from "./types";

export function parseTrade(raw: RawTrade): Trade {
  const size = Number(raw.size) || 0;
  const price = Number(raw.price) || 0;
  const name = raw.name && !raw.name.startsWith("0x")
    ? raw.name
    : raw.pseudonym || raw.proxyWallet?.slice(0, 10) || "Anon";

  // timestamp from the API is unix SECONDS — must multiply by 1000 for JS Date
  const ms = Number(raw.timestamp) * 1000;
  const matchTime = Number.isFinite(ms) && ms > 0 ? new Date(ms).toISOString() : new Date().toISOString();

  return {
    id: raw.transactionHash
      ? `${raw.transactionHash}-${raw.outcomeIndex}-${raw.timestamp}`
      : `${raw.proxyWallet}-${raw.asset}-${raw.timestamp}`,
    side: raw.side,
    size,
    price,
    usd: size * price,
    matchTime,
    outcome: raw.outcome || "—",
    outcomeIndex: raw.outcomeIndex,
    marketTitle: raw.title || "Unknown Market",
    marketSlug: raw.slug || "",
    eventSlug: raw.eventSlug || raw.slug || "",
    traderName: name,
    traderWallet: raw.proxyWallet || "",
    proxyWallet: raw.proxyWallet || "",
    conditionId: raw.conditionId || "",
  };
}

/**
 * Copy-trading signal builder.
 *
 * Groups trades by (market, outcome) — NOT just market — because what a
 * copy trader cares about is: "are many different whales independently
 * buying the SAME outcome (Yes/No/candidate X)?" A market with whales
 * split between Yes and No isn't a signal; a market where 5 distinct
 * whales all bought "Yes" at $0.60-0.70 is.
 */
export function buildHotMarkets(trades: Trade[]): HotMarket[] {
  const byKey = new Map<string, Trade[]>();
  for (const t of trades) {
    const key = `${t.marketTitle}|||${t.outcome}`;
    if (!byKey.has(key)) byKey.set(key, []);
    byKey.get(key)!.push(t);
  }

  const clusters: HotMarket[] = [];
  for (const [, group] of byKey) {
    const buys = group.filter(t => t.side === "BUY");
    const sells = group.filter(t => t.side === "SELL");
    const buyVolume = buys.reduce((s, t) => s + t.usd, 0);
    const sellVolume = sells.reduce((s, t) => s + t.usd, 0);
    const total = buyVolume + sellVolume;

    const buyerWallets = new Set(buys.map(t => t.traderWallet));
    const sellerWallets = new Set(sells.map(t => t.traderWallet));

    const buySizeSum = buys.reduce((s, t) => s + t.size, 0);
    const avgBuyPrice = buySizeSum > 0
      ? buys.reduce((s, t) => s + t.price * t.size, 0) / buySizeSum
      : 0;

    const sortedBuysByTime = [...buys].sort(
      (a, b) => new Date(b.matchTime).getTime() - new Date(a.matchTime).getTime()
    );
    const latestBuyPrice = sortedBuysByTime[0]?.price ?? 0;

    const pctBuyPressure = total > 0 ? (buyVolume / total) * 100 : 0;

    const sortedByTime = [...group].sort(
      (a, b) => new Date(b.matchTime).getTime() - new Date(a.matchTime).getTime()
    );

    clusters.push({
      marketTitle: group[0].marketTitle,
      marketSlug: group[0].marketSlug,
      eventSlug: group[0].eventSlug,
      conditionId: group[0].conditionId,
      outcome: group[0].outcome,
      buyVolume,
      sellVolume,
      totalVolume: total,
      buyerCount: buyerWallets.size,
      sellerCount: sellerWallets.size,
      tradeCount: group.length,
      avgBuyPrice,
      latestBuyPrice,
      pctBuyPressure,
      isCopySignal: buyerWallets.size >= 3 && pctBuyPressure >= 70,
      latestTime: sortedByTime[0].matchTime,
    });
  }

  // Copy signals first, then by distinct buyer count, then by buy $ volume
  return clusters.sort((a, b) => {
    if (a.isCopySignal !== b.isCopySignal) return a.isCopySignal ? -1 : 1;
    if (b.buyerCount !== a.buyerCount) return b.buyerCount - a.buyerCount;
    return b.buyVolume - a.buyVolume;
  });
}

export function timeAgo(dateStr: string): string {
  const t = new Date(dateStr).getTime();
  if (!Number.isFinite(t)) return "—";
  const diff = Date.now() - t;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

/** Absolute local date+time, e.g. "Jul 30, 2:14 PM" */
export function fmtDateTime(dateStr: string): string {
  const d = new Date(dateStr);
  if (!Number.isFinite(d.getTime())) return "—";
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** Absolute local date only, e.g. "Aug 6, 2026" */
export function fmtDate(dateStr?: string | null): string {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (!Number.isFinite(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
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
