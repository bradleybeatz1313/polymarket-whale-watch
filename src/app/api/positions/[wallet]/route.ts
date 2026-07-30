import { NextRequest, NextResponse } from "next/server";
import { fetchPositions } from "@/lib/polymarket";
import { getCached, setCache, getStale } from "@/lib/cache";

const TTL = 120_000; // 2min

export async function GET(
  req: NextRequest,
  { params }: { params: { wallet: string } }
) {
  const { wallet } = params;
  const key = `pos:${wallet}`;

  const cached = getCached<unknown>(key);
  if (cached) return NextResponse.json(cached);

  try {
    const data = await fetchPositions(wallet);
    setCache(key, data, TTL);
    return NextResponse.json(data);
  } catch (err) {
    const stale = getStale<unknown>(key);
    if (stale) return NextResponse.json(stale);
    return NextResponse.json(
      { error: "Failed to fetch positions", detail: String(err) },
      { status: 502 }
    );
  }
}
