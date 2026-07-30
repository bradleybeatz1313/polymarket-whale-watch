"use client";
import { useMemo } from "react";
import { Trade, HotMarket } from "@/lib/types";
import { fmtUsd } from "@/lib/utils";

interface Props {
  trades: Trade[];
  hotMarkets: HotMarket[];
}

export default function Charts({ trades, hotMarkets }: Props) {
  const totalBuy = useMemo(() => trades.filter(t => t.side === "BUY").reduce((s, t) => s + t.usd, 0), [trades]);
  const totalSell = useMemo(() => trades.filter(t => t.side === "SELL").reduce((s, t) => s + t.usd, 0), [trades]);
  const total = totalBuy + totalSell;
  const buyPct = total > 0 ? (totalBuy / total) * 100 : 50;

  const top10 = hotMarkets.slice(0, 10);
  const maxVol = top10.length > 0 ? Math.max(...top10.map(m => m.totalVolume)) : 1;

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {/* Buy vs Sell Donut */}
      <div className="rounded-lg border p-5" style={{ background: "#161b22", borderColor: "#30363d" }}>
        <h3 className="text-sm font-medium mb-4" style={{ color: "#8b949e" }}>Buy vs Sell Split</h3>
        <div className="flex items-center gap-6">
          <div className="relative w-40 h-40 flex-shrink-0">
            <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
              <circle cx="18" cy="18" r="14" fill="none" stroke="#21262d" strokeWidth="5" />
              <circle
                cx="18" cy="18" r="14" fill="none"
                stroke="#3fb950" strokeWidth="5"
                strokeDasharray={`${buyPct * 0.88} ${100 * 0.88}`}
                strokeLinecap="round"
              />
              <circle
                cx="18" cy="18" r="14" fill="none"
                stroke="#f85149" strokeWidth="5"
                strokeDasharray={`${(100 - buyPct) * 0.88} ${100 * 0.88}`}
                strokeDashoffset={`${-buyPct * 0.88}`}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <div className="text-lg font-bold">{fmtUsd(total)}</div>
                <div className="text-xs" style={{ color: "#8b949e" }}>total</div>
              </div>
            </div>
          </div>
          <div className="space-y-3 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full" style={{ background: "#3fb950" }} />
              <span style={{ color: "#8b949e" }}>Buy:</span>
              <span className="font-mono font-bold" style={{ color: "#3fb950" }}>{fmtUsd(totalBuy)}</span>
              <span className="text-xs" style={{ color: "#8b949e" }}>({buyPct.toFixed(0)}%)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full" style={{ background: "#f85149" }} />
              <span style={{ color: "#8b949e" }}>Sell:</span>
              <span className="font-mono font-bold" style={{ color: "#f85149" }}>{fmtUsd(totalSell)}</span>
              <span className="text-xs" style={{ color: "#8b949e" }}>({(100 - buyPct).toFixed(0)}%)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Top Markets Bar Chart */}
      <div className="rounded-lg border p-5" style={{ background: "#161b22", borderColor: "#30363d" }}>
        <h3 className="text-sm font-medium mb-4" style={{ color: "#8b949e" }}>Whale $ by Market (Top 10)</h3>
        <div className="space-y-2">
          {top10.map((m) => {
            const buyW = m.totalVolume > 0 ? (m.buyVolume / maxVol) * 100 : 0;
            const sellW = m.totalVolume > 0 ? (m.sellVolume / maxVol) * 100 : 0;
            return (
              <div key={m.marketTitle}>
                <div className="flex justify-between text-xs mb-0.5">
                  <span className="truncate max-w-[200px]">{m.marketTitle}</span>
                  <span className="font-mono" style={{ color: "#8b949e" }}>{fmtUsd(m.totalVolume)}</span>
                </div>
                <div className="h-4 rounded flex overflow-hidden" style={{ background: "#21262d" }}>
                  <div className="h-full" style={{ width: `${buyW}%`, background: "#3fb950" }} />
                  <div className="h-full" style={{ width: `${sellW}%`, background: "#f85149" }} />
                </div>
              </div>
            );
          })}
          {top10.length === 0 && (
            <div className="text-center py-8 text-sm" style={{ color: "#8b949e" }}>No data</div>
          )}
        </div>
      </div>

      {/* Trade Size Distribution */}
      <div className="rounded-lg border p-5 md:col-span-2" style={{ background: "#161b22", borderColor: "#30363d" }}>
        <h3 className="text-sm font-medium mb-4" style={{ color: "#8b949e" }}>Trade Size Distribution</h3>
        <div className="grid grid-cols-4 gap-4 text-center">
          {[
            { label: "$10K–$25K", min: 10000, max: 25000, color: "#58a6ff" },
            { label: "$25K–$50K", min: 25000, max: 50000, color: "#bc8cff" },
            { label: "$50K–$100K", min: 50000, max: 100000, color: "#d29922" },
            { label: "$100K+", min: 100000, max: Infinity, color: "#f85149" },
          ].map(({ label, min, max, color }) => {
            const count = trades.filter(t => t.usd >= min && t.usd < max).length;
            const vol = trades.filter(t => t.usd >= min && t.usd < max).reduce((s, t) => s + t.usd, 0);
            return (
              <div key={label} className="rounded-lg p-3" style={{ background: "#21262d" }}>
                <div className="text-2xl font-bold font-mono" style={{ color }}>{count}</div>
                <div className="text-xs mt-1" style={{ color: "#8b949e" }}>{label}</div>
                <div className="text-xs font-mono mt-0.5" style={{ color }}>{fmtUsd(vol)}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
