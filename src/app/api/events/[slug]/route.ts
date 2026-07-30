import { NextRequest, NextResponse } from "next/server";
import { getCached, setCache, getStale } from "@/lib/cache";

const TTL = 3_600_000; // 1hr — resolution dates rarely change
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36";

// Proxies gamma-api.polymarket.com for a specific MARKET's resolution date
// (not the event's). This route is named "events" for historical reasons
// but the [slug] param here must be a *market* slug (Trade.marketSlug),
// not an event slug — a single Polymarket "event" can bundle several
// markets with different resolution dates (e.g. "by July 31" and "by
// Aug 31" variants of the same question), so looking up by event slug
// silently returns the wrong date for any market that isn't the primary
// one in that bundle. Querying /markets?slug= gives the exact date for
// the specific market a trade actually happened in.
export async function GET(
  req: NextRequest,
  { params }: { params: { slug: string } }
) {
  const { slug } = params;
  const key = `market-date:${slug}`;

  const cached = getCached<unknown>(key);
  if (cached) return NextResponse.json(cached);

  try {
    const url = `https://gamma-api.polymarket.com/markets?slug=${encodeURIComponent(slug)}`;
    const res = await fetch(url, { headers: { "User-Agent": UA }, next: { revalidate: 0 } });
    if (!res.ok) throw new Error(`gamma-api ${res.status}`);
    const data = await res.json();
    const market = Array.isArray(data) ? data[0] : data;
    const result = {
      slug,
      startDate: market?.startDate ?? null,
      endDate: market?.endDate ?? null,
    };
    setCache(key, result, TTL);
    return NextResponse.json(result);
  } catch (err) {
    const stale = getStale<unknown>(key);
    if (stale) return NextResponse.json(stale);
    return NextResponse.json({ slug, startDate: null, endDate: null, error: String(err) }, { status: 200 });
  }
}
