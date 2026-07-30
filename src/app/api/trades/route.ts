import { NextRequest, NextResponse } from "next/server";
import { fetchTrades } from "@/lib/polymarket";
import { getCached, setCache, getStale } from "@/lib/cache";

const TTL = 60_000; // 60s

export async function GET(req: NextRequest) {
  const minUsd = parseInt(req.nextUrl.searchParams.get("minUsd") || "10000");
  const limit = parseInt(req.nextUrl.searchParams.get("limit") || "50");
  const key = `trades:${minUsd}:${limit}`;

  const cached = getCached<unknown>(key);
  if (cached) {
    return NextResponse.json(cached);
  }

  try {
    const data = await fetchTrades(minUsd, limit);
    setCache(key, data, TTL);
    return NextResponse.json(data);
  } catch (err) {
    const stale = getStale<unknown>(key);
    if (stale) {
      return NextResponse.json(stale);
    }
    return NextResponse.json(
      { error: "Failed to fetch trades", detail: String(err) },
      { status: 502 }
    );
  }
}
