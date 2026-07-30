"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { fmtUsd, fmtPct, fmtDate, fmtDateTime, parseTrade, timeAgo, outcomeColor } from "@/lib/utils";
import { Trade, RawTrade } from "@/lib/types";

interface Pos {
  title: string;
  outcome: string;
  size: number;
  avgPrice: number;
  curPrice: number;
  currentValue: number;
  cashPnl: number;
  percentPnl: number;
  slug: string;
  conditionId: string;
  endDate: string;
}

export default function TraderPage() {
  const { wallet } = useParams<{ wallet: string }>();
  const [positions, setPositions] = useState<Pos[]>([]);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"positions" | "trades">("positions");

  useEffect(() => {
    if (!wallet) return;
    const load = async () => {
      setLoading(true);
      try {
        const [posRes, tradeRes] = await Promise.all([
          fetch(`/api/positions/${wallet}`),
          fetch(`/api/trades?minUsd=1000&limit=100`),
        ]);

        if (posRes.ok) {
          const posData = await posRes.json();
          const list = Array.isArray(posData) ? posData : posData.positions || [];
          setPositions(
            list.map((p: Record<string, unknown>) => ({
              title: (p.title as string) || "Unknown",
              outcome: (p.outcome as string) || "",
              size: parseFloat(String(p.size || 0)),
              avgPrice: parseFloat(String(p.avgPrice || 0)),
              curPrice: parseFloat(String(p.curPrice || 0)),
              currentValue: parseFloat(String(p.currentValue || 0)),
              cashPnl: parseFloat(String(p.cashPnl || 0)),
              percentPnl: parseFloat(String(p.percentPnl || 0)),
              slug: (p.slug as string) || "",
              conditionId: (p.conditionId as string) || (p.market as string) || "",
              endDate: (p.endDate as string) || "",
            }))
          );
        }

        if (tradeRes.ok) {
          const rawTrades: RawTrade[] = await tradeRes.json();
          const parsed = (Array.isArray(rawTrades) ? rawTrades : [])
            .map(parseTrade)
            .filter(t => t.traderWallet === wallet || t.proxyWallet === wallet)
            .sort((a, b) => new Date(b.matchTime).getTime() - new Date(a.matchTime).getTime());
          setTrades(parsed);
        }
      } catch {
        // silently fail
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [wallet]);

  const totalValue = positions.reduce((s, p) => s + p.currentValue, 0);
  const totalPnl = positions.reduce((s, p) => s + p.cashPnl, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link href="/" className="text-sm hover:underline" style={{ color: "#58a6ff" }}>← Back</Link>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-mono">{wallet?.slice(0, 6)}...{wallet?.slice(-4)}</h1>
          <a
            href={`https://polymarket.com/profile/${wallet}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm hover:underline"
            style={{ color: "#58a6ff" }}
          >
            View on Polymarket ↗
          </a>
        </div>
        <div className="flex gap-4">
          <div className="rounded-lg p-3 text-center" style={{ background: "#161b22", border: "1px solid #30363d" }}>
            <div className="text-xs" style={{ color: "#8b949e" }}>Portfolio Value</div>
            <div className="text-lg font-mono font-bold">{fmtUsd(totalValue)}</div>
          </div>
          <div className="rounded-lg p-3 text-center" style={{ background: "#161b22", border: "1px solid #30363d" }}>
            <div className="text-xs" style={{ color: "#8b949e" }}>Total PnL</div>
            <div className="text-lg font-mono font-bold" style={{ color: totalPnl >= 0 ? "#3fb950" : "#f85149" }}>
              {totalPnl >= 0 ? "+" : ""}{fmtUsd(Math.abs(totalPnl))}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b" style={{ borderColor: "#30363d" }}>
        {([
          ["positions", `Positions (${positions.length})`],
          ["trades", `Recent Trades (${trades.length})`],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className="px-4 py-2 text-sm font-medium border-b-2 -mb-px"
            style={{
              borderColor: tab === key ? "#58a6ff" : "transparent",
              color: tab === key ? "#e6edf3" : "#8b949e",
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-12" style={{ color: "#8b949e" }}>Loading trader data...</div>
      ) : tab === "positions" ? (
        <div className="rounded-lg border overflow-hidden" style={{ background: "#161b22", borderColor: "#30363d" }}>
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: "#21262d" }}>
                <th className="px-4 py-3 text-left font-medium" style={{ color: "#8b949e" }}>Market</th>
                <th className="px-4 py-3 text-left font-medium" style={{ color: "#8b949e" }}>Outcome</th>
                <th className="px-4 py-3 text-right font-medium" style={{ color: "#8b949e" }}>Size</th>
                <th className="px-4 py-3 text-right font-medium" style={{ color: "#8b949e" }}>Avg Price</th>
                <th className="px-4 py-3 text-right font-medium" style={{ color: "#8b949e" }}>Cur Price</th>
                <th className="px-4 py-3 text-left font-medium" style={{ color: "#8b949e" }}>Resolves</th>
                <th className="px-4 py-3 text-right font-medium" style={{ color: "#8b949e" }}>Value</th>
                <th className="px-4 py-3 text-right font-medium" style={{ color: "#8b949e" }}>PnL</th>
              </tr>
            </thead>
            <tbody>
              {positions.map((p, i) => (
                <tr key={i} className="border-t" style={{ borderColor: "#30363d" }}>
                  <td className="px-4 py-3 max-w-[250px] truncate">{p.title}</td>
                  <td className="px-4 py-3">
                    <span
                      className="px-2 py-0.5 rounded text-xs font-bold uppercase"
                      style={{ background: outcomeColor(p.outcome).bg, color: outcomeColor(p.outcome).fg }}
                    >
                      {p.outcome}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-mono">{p.size.toFixed(0)}</td>
                  <td className="px-4 py-3 text-right font-mono">{(p.avgPrice * 100).toFixed(0)}¢</td>
                  <td className="px-4 py-3 text-right font-mono">{(p.curPrice * 100).toFixed(0)}¢</td>
                  <td className="px-4 py-3 whitespace-nowrap text-xs" style={{ color: "#8b949e" }}>{fmtDate(p.endDate)}</td>
                  <td className="px-4 py-3 text-right font-mono font-bold">{fmtUsd(p.currentValue)}</td>
                  <td className="px-4 py-3 text-right font-mono font-bold" style={{ color: p.cashPnl >= 0 ? "#3fb950" : "#f85149" }}>
                    {p.cashPnl >= 0 ? "+" : ""}{fmtUsd(Math.abs(p.cashPnl))}
                    <span className="ml-1 text-xs">({fmtPct(p.percentPnl)})</span>
                  </td>
                </tr>
              ))}
              {positions.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center" style={{ color: "#8b949e" }}>No positions found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-lg border overflow-hidden" style={{ background: "#161b22", borderColor: "#30363d" }}>
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: "#21262d" }}>
                <th className="px-4 py-3 text-left font-medium" style={{ color: "#8b949e" }}>Time</th>
                <th className="px-4 py-3 text-left font-medium" style={{ color: "#8b949e" }}>Side</th>
                <th className="px-4 py-3 text-right font-medium" style={{ color: "#8b949e" }}>Amount</th>
                <th className="px-4 py-3 text-left font-medium" style={{ color: "#8b949e" }}>Outcome</th>
                <th className="px-4 py-3 text-left font-medium" style={{ color: "#8b949e" }}>Market</th>
              </tr>
            </thead>
            <tbody>
              {trades.slice(0, 30).map((t) => (
                <tr key={t.id} className="border-t" style={{ borderColor: "#30363d" }}>
                  <td className="px-4 py-3" style={{ color: "#8b949e" }} title={fmtDateTime(t.matchTime)}>{timeAgo(t.matchTime)}</td>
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
                  <td className="px-4 py-3 text-right font-mono font-bold">{fmtUsd(t.usd)}</td>
                  <td className="px-4 py-3">
                    <span
                      className="px-2 py-0.5 rounded text-xs font-bold uppercase"
                      style={{ background: outcomeColor(t.outcome).bg, color: outcomeColor(t.outcome).fg }}
                    >
                      {t.outcome}
                    </span>
                  </td>
                  <td className="px-4 py-3 truncate max-w-[300px]">{t.marketTitle}</td>
                </tr>
              ))}
              {trades.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center" style={{ color: "#8b949e" }}>No recent trades found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
