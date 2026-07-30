import { NextRequest, NextResponse } from "next/server";
import { fetchLeaderboard } from "@/lib/polymarket";
import { getCached, setCache, getStale } from "@/lib/cache";

const TTL = 300_000; // 5min

export async function GET(req: NextRequest) {
  const window = req.nextUrl.searchParams.get("window") || "week";
  const rankType = req.nextUrl.searchParams.get("rankType") || "pnl";
  const limit = parseInt(req.nextUrl.searchParams.get("limit") || "20");
  const key = `lb:${window}:${rankType}:${limit}`;

  const cached = getCached<unknown>(key);
  if (cached) return NextResponse.json(cached);

  try {
    const data = await fetchLeaderboard(window, rankType, limit);
    setCache(key, data, TTL);
    return NextResponse.json(data);
  } catch (err) {
    const stale = getStale<unknown>(key);
    if (stale) return NextResponse.json(stale);
    return NextResponse.json(
      { error: "Failed to fetch leaderboard", detail: String(err) },
      { status: 502 }
    );
  }
}
