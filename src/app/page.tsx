"use client";
import { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { Trade, HotMarket, RawTrade } from "@/lib/types";
import { parseTrade, buildHotMarkets, timeAgo, fmtUsd, outcomeColor } from "@/lib/utils";
import Charts from "@/components/Charts";

const THRESHOLDS = [10000, 25000, 50000, 100000];

type SortKey = "time" | "usd" | "market" | "trader";

export default function Dashboard() {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [threshold, setThreshold] = useState(10000);
  const [sideFilter, setSideFilter] = useState<"ALL" | "BUY" | "SELL">("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [tab, setTab] = useState<"feed" | "hot" | "charts">("feed");
  const [sortKey, setSortKey] = useState<SortKey>("time");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir(d => (d === "desc" ? "asc" : "desc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  };

  const sortArrow = (key: SortKey) =>
    sortKey === key ? (sortDir === "desc" ? " ↓" : " ↑") : "";

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch(`/api/trades?minUsd=${threshold}&limit=100`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const raw: RawTrade[] = await res.json();
      const parsed = (Array.isArray(raw) ? raw : [])
        .map(parseTrade)
        .filter((t) => t.usd >= threshold)
        .sort((a, b) => new Date(b.matchTime).getTime() - new Date(a.matchTime).getTime());
      setTrades(parsed);
      setLastUpdate(new Date());
      setError(null);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }, [threshold]);

  useEffect(() => {
    fetchData();
    const iv = setInterval(fetchData, 60_000);
    return () => clearInterval(iv);
  }, [fetchData]);

  const filtered = useMemo(() => {
    const base = sideFilter === "ALL" ? trades : trades.filter((t) => t.side === sideFilter);
    const sorted = [...base].sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case "time":
          cmp = new Date(a.matchTime).getTime() - new Date(b.matchTime).getTime();
          break;
        case "usd":
          cmp = a.usd - b.usd;
          break;
        case "market":
          cmp = a.marketTitle.localeCompare(b.marketTitle);
          break;
        case "trader":
          cmp = a.traderName.localeCompare(b.traderName);
          break;
      }
      return sortDir === "desc" ? -cmp : cmp;
    });
    return sorted;
  }, [trades, sideFilter, sortKey, sortDir]);

  const hotMarkets = useMemo(() => buildHotMarkets(trades), [trades]);

  const herdMarkets = useMemo(
    () => new Set(hotMarkets.filter((m) => m.isHerdSignal).map((m) => m.marketTitle)),
    [hotMarkets]
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="text-4xl mb-3">🐋</div>
          <div style={{ color: "#8b949e" }}>Loading whale trades...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Whale Trade Dashboard</h1>
          <p className="text-sm mt-1" style={{ color: "#8b949e" }}>
            {trades.length} whale trades tracked
            {lastUpdate && ` · Updated ${timeAgo(lastUpdate.toISOString())}`}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex rounded-lg overflow-hidden border" style={{ borderColor: "#30363d" }}>
            {THRESHOLDS.map((t) => (
              <button
                key={t}
                onClick={() => { setThreshold(t); setLoading(true); }}
                className="px-3 py-1.5 text-xs font-medium transition-colors"
                style={{
                  background: threshold === t ? "#21262d" : "#161b22",
                  color: threshold === t ? "#e6edf3" : "#8b949e",
                }}
              >
                {fmtUsd(t)}+
              </button>
            ))}
          </div>
          <div className="flex rounded-lg overflow-hidden border" style={{ borderColor: "#30363d" }}>
            {(["ALL", "BUY", "SELL"] as const).map((s) => (
              <button
                key={s}
                onClick={() => setSideFilter(s)}
                className="px-3 py-1.5 text-xs font-medium transition-colors"
                style={{
                  background: sideFilter === s ? "#21262d" : "#161b22",
                  color:
                    sideFilter === s
                      ? s === "BUY" ? "#3fb950" : s === "SELL" ? "#f85149" : "#e6edf3"
                      : "#8b949e",
                }}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-lg p-3 text-sm" style={{ background: "#f8514922", color: "#f85149", border: "1px solid #f8514944" }}>
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 border-b" style={{ borderColor: "#30363d" }}>
        {([
          ["feed", "🐋 Whale Feed"],
          ["hot", "🔥 Hot Markets"],
          ["charts", "📊 Charts"],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className="px-4 py-2 text-sm font-medium border-b-2 transition-colors -mb-px"
            style={{
              borderColor: tab === key ? "#58a6ff" : "transparent",
              color: tab === key ? "#e6edf3" : "#8b949e",
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Feed Tab */}
      {tab === "feed" && (
        <div className="rounded-lg border overflow-hidden" style={{ background: "#161b22", borderColor: "#30363d" }}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ background: "#21262d" }}>
                  <th
                    className="px-4 py-3 text-left font-medium cursor-pointer select-none hover:opacity-80"
                    style={{ color: sortKey === "time" ? "#58a6ff" : "#8b949e" }}
                    onClick={() => toggleSort("time")}
                  >
                    Time{sortArrow("time")}
                  </th>
                  <th className="px-4 py-3 text-left font-medium" style={{ color: "#8b949e" }}>Side</th>
                  <th
                    className="px-4 py-3 text-right font-medium cursor-pointer select-none hover:opacity-80"
                    style={{ color: sortKey === "usd" ? "#58a6ff" : "#8b949e" }}
                    onClick={() => toggleSort("usd")}
                  >
                    Amount{sortArrow("usd")}
                  </th>
                  <th className="px-4 py-3 text-left font-medium" style={{ color: "#8b949e" }}>Outcome</th>
                  <th
                    className="px-4 py-3 text-left font-medium cursor-pointer select-none hover:opacity-80"
                    style={{ color: sortKey === "market" ? "#58a6ff" : "#8b949e" }}
                    onClick={() => toggleSort("market")}
                  >
                    Market{sortArrow("market")}
                  </th>
                  <th
                    className="px-4 py-3 text-left font-medium cursor-pointer select-none hover:opacity-80"
                    style={{ color: sortKey === "trader" ? "#58a6ff" : "#8b949e" }}
                    onClick={() => toggleSort("trader")}
                  >
                    Trader{sortArrow("trader")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.slice(0, 50).map((t) => {
                  const isHerd = herdMarkets.has(t.marketTitle);
                  return (
                    <tr
                      key={t.id}
                      className="border-t transition-colors hover:opacity-90"
                      style={{
                        borderColor: isHerd ? "#d2992244" : "#30363d",
                        background: isHerd ? "#d2992208" : undefined,
                        boxShadow: isHerd ? "inset 3px 0 0 #d29922" : undefined,
                      }}
                    >
                      <td className="px-4 py-3 whitespace-nowrap" style={{ color: "#8b949e" }}>
                        {timeAgo(t.matchTime)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className="px-2 py-0.5 rounded text-xs font-bold"
                          style={{
                            background: t.side === "BUY" ? "#3fb95020" : "#f8514920",
                            color: t.side === "BUY" ? "#3fb950" : "#f85149",
                          }}
                        >
                          {t.side}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold">
                        {fmtUsd(t.usd)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className="px-2 py-0.5 rounded text-xs font-bold uppercase"
                          style={{
                            background: outcomeColor(t.outcome).bg,
                            color: outcomeColor(t.outcome).fg,
                          }}
                        >
                          {t.outcome}
                        </span>
                        <span className="ml-1.5 text-xs" style={{ color: "#8b949e" }}>
                          @{(t.price * 100).toFixed(0)}¢
                        </span>
                      </td>
                      <td className="px-4 py-3 max-w-[300px] truncate">
                        {isHerd && (
                          <span
                            className="text-xs font-bold mr-2 px-1.5 py-0.5 rounded"
                            style={{ background: "#d2992230", color: "#d29922" }}
                          >
                            HERD
                          </span>
                        )}
                        {t.marketTitle}
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/trader/${t.proxyWallet}`}
                          className="hover:underline"
                          style={{ color: "#58a6ff" }}
                        >
                          {t.traderName}
                        </Link>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center" style={{ color: "#8b949e" }}>
                      No trades above {fmtUsd(threshold)} threshold
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Hot Markets Tab */}
      {tab === "hot" && (
        <div className="grid gap-3">
          {hotMarkets.slice(0, 15).map((m) => (
            <div
              key={m.marketTitle}
              className="rounded-lg border p-4 transition-all"
              style={{
                background: "#161b22",
                borderColor: m.isHerdSignal ? "#d29922" : "#30363d",
                boxShadow: m.isHerdSignal ? "0 0 12px rgba(210,153,34,0.2)" : undefined,
              }}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    {m.isHerdSignal && (
                      <span
                        className="text-xs font-bold px-2 py-0.5 rounded"
                        style={{ background: "#d2992230", color: "#d29922" }}
                      >
                        🔥 HERD SIGNAL
                      </span>
                    )}
                    <h3 className="font-medium truncate">{m.marketTitle}</h3>
                  </div>
                  <div className="flex flex-wrap gap-4 mt-2 text-sm">
                    <span>
                      <span style={{ color: "#8b949e" }}>Volume: </span>
                      <span className="font-mono font-bold">{fmtUsd(m.totalVolume)}</span>
                    </span>
                    <span>
                      <span style={{ color: "#8b949e" }}>Net Flow: </span>
                      <span
                        className="font-mono font-bold"
                        style={{ color: m.netFlow >= 0 ? "#3fb950" : "#f85149" }}
                      >
                        {m.netFlow >= 0 ? "+" : ""}{fmtUsd(Math.abs(m.netFlow))}
                      </span>
                    </span>
                    <span>
                      <span style={{ color: "#8b949e" }}>Whales: </span>
                      <span className="font-bold">{m.whaleCount}</span>
                    </span>
                    <span>
                      <span style={{ color: "#8b949e" }}>Trades: </span>
                      <span>{m.tradeCount}</span>
                    </span>
                    <span>
                      <span style={{ color: "#8b949e" }}>Direction: </span>
                      <span
                        className="font-bold"
                        style={{ color: m.direction === "BUY" ? "#3fb950" : "#f85149" }}
                      >
                        {m.pctOneSided.toFixed(0)}% {m.direction}
                      </span>
                    </span>
                  </div>
                </div>
                <div className="w-32 flex-shrink-0">
                  <div className="flex justify-between text-xs mb-1">
                    <span style={{ color: "#3fb950" }}>{fmtUsd(m.buyVolume)}</span>
                    <span style={{ color: "#f85149" }}>{fmtUsd(m.sellVolume)}</span>
                  </div>
                  <div className="h-2 rounded-full overflow-hidden flex" style={{ background: "#21262d" }}>
                    <div
                      className="h-full rounded-l-full"
                      style={{
                        width: `${m.totalVolume > 0 ? (m.buyVolume / m.totalVolume) * 100 : 50}%`,
                        background: "#3fb950",
                      }}
                    />
                    <div
                      className="h-full rounded-r-full"
                      style={{
                        width: `${m.totalVolume > 0 ? (m.sellVolume / m.totalVolume) * 100 : 50}%`,
                        background: "#f85149",
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
          {hotMarkets.length === 0 && (
            <div className="text-center py-12" style={{ color: "#8b949e" }}>No market data</div>
          )}
        </div>
      )}

      {/* Charts Tab */}
      {tab === "charts" && <Charts trades={trades} hotMarkets={hotMarkets} />}
    </div>
  );
}
