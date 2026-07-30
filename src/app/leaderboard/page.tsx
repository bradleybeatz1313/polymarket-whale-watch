"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { fmtUsd } from "@/lib/utils";

interface LBEntry {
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

const WINDOWS = ["day", "week", "month", "all"] as const;
const RANK_TYPES = ["pnl", "vol"] as const;

export default function LeaderboardPage() {
  const [entries, setEntries] = useState<LBEntry[]>([]);
  const [window, setWindow] = useState<string>("week");
  const [rankType, setRankType] = useState<string>("pnl");
  const [loading, setLoading] = useState(true);

  const fetchLB = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/leaderboard?window=${window}&rankType=${rankType}&limit=25`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      // API may return { leaderboard: [...] } or just [...]
      const list = Array.isArray(data) ? data : data.leaderboard || data.leaders || [];
      setEntries(
        list.map((e: Record<string, unknown>, i: number) => ({
          rank: (e.rank as number) || i + 1,
          name: (e.name as string) || "",
          pseudonym: (e.pseudonym as string) || "",
          proxyWallet: (e.proxyWallet as string) || (e.userAddress as string) || "",
          profileImage: e.profileImage as string | undefined,
          pnl: parseFloat(String(e.pnl || 0)),
          volume: parseFloat(String(e.volume || 0)),
          numTrades: parseInt(String(e.numTrades || e.numberOfTrades || 0)),
          markets: parseInt(String(e.markets || e.numberOfMarkets || 0)),
        }))
      );
    } catch {
      setEntries([]);
    } finally {
      setLoading(false);
    }
  }, [window, rankType]);

  useEffect(() => {
    fetchLB();
  }, [fetchLB]);

  const displayName = (e: LBEntry) =>
    e.name && !e.name.startsWith("0x") ? e.name : e.pseudonym || e.proxyWallet?.slice(0, 10) || "Anon";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Leaderboard</h1>
        <div className="flex items-center gap-3">
          <div className="flex rounded-lg overflow-hidden border" style={{ borderColor: "#30363d" }}>
            {WINDOWS.map((w) => (
              <button
                key={w}
                onClick={() => setWindow(w)}
                className="px-3 py-1.5 text-xs font-medium capitalize"
                style={{
                  background: window === w ? "#21262d" : "#161b22",
                  color: window === w ? "#e6edf3" : "#8b949e",
                }}
              >
                {w}
              </button>
            ))}
          </div>
          <div className="flex rounded-lg overflow-hidden border" style={{ borderColor: "#30363d" }}>
            {RANK_TYPES.map((r) => (
              <button
                key={r}
                onClick={() => setRankType(r)}
                className="px-3 py-1.5 text-xs font-medium uppercase"
                style={{
                  background: rankType === r ? "#21262d" : "#161b22",
                  color: rankType === r ? "#e6edf3" : "#8b949e",
                }}
              >
                {r === "pnl" ? "PnL" : "Volume"}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-lg border overflow-hidden" style={{ background: "#161b22", borderColor: "#30363d" }}>
        {loading ? (
          <div className="text-center py-12" style={{ color: "#8b949e" }}>Loading leaderboard...</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: "#21262d" }}>
                <th className="px-4 py-3 text-left font-medium w-12" style={{ color: "#8b949e" }}>#</th>
                <th className="px-4 py-3 text-left font-medium" style={{ color: "#8b949e" }}>Trader</th>
                <th className="px-4 py-3 text-right font-medium" style={{ color: "#8b949e" }}>PnL</th>
                <th className="px-4 py-3 text-right font-medium" style={{ color: "#8b949e" }}>Volume</th>
                <th className="px-4 py-3 text-right font-medium" style={{ color: "#8b949e" }}>Trades</th>
                <th className="px-4 py-3 text-right font-medium" style={{ color: "#8b949e" }}>Markets</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e) => (
                <tr key={e.proxyWallet || e.rank} className="border-t" style={{ borderColor: "#30363d" }}>
                  <td className="px-4 py-3 font-mono" style={{ color: "#8b949e" }}>
                    {e.rank <= 3 ? ["🥇", "🥈", "🥉"][e.rank - 1] : e.rank}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/trader/${e.proxyWallet}`}
                      className="font-medium hover:underline"
                      style={{ color: "#58a6ff" }}
                    >
                      {displayName(e)}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold" style={{ color: e.pnl >= 0 ? "#3fb950" : "#f85149" }}>
                    {e.pnl >= 0 ? "+" : ""}{fmtUsd(Math.abs(e.pnl))}
                  </td>
                  <td className="px-4 py-3 text-right font-mono">{fmtUsd(e.volume)}</td>
                  <td className="px-4 py-3 text-right" style={{ color: "#8b949e" }}>{e.numTrades.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right" style={{ color: "#8b949e" }}>{e.markets}</td>
                </tr>
              ))}
              {entries.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center" style={{ color: "#8b949e" }}>
                    No leaderboard data
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
