import { NextRequest, NextResponse } from "next/server";
import { fetchHolders } from "@/lib/polymarket";
import { getCached, setCache, getStale } from "@/lib/cache";

const TTL = 300_000; // 5min

export async function GET(
  req: NextRequest,
  { params }: { params: { conditionId: string } }
) {
  const { conditionId } = params;
  const key = `holders:${conditionId}`;

  const cached = getCached<unknown>(key);
  if (cached) return NextResponse.json(cached);

  try {
    const data = await fetchHolders(conditionId);
    setCache(key, data, TTL);
    return NextResponse.json(data);
  } catch (err) {
    const stale = getStale<unknown>(key);
    if (stale) return NextResponse.json(stale);
    return NextResponse.json(
      { error: "Failed to fetch holders", detail: String(err) },
      { status: 502 }
    );
  }
}
