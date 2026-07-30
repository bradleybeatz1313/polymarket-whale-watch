import { NextRequest, NextResponse } from "next/server";
import { getCached, setCache, getStale } from "@/lib/cache";

const TTL = 3_600_000; // 1hr — resolution dates rarely change
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36";

// Proxies gamma-api.polymarket.com for event metadata (start/end date).
// Separate from data-api.polymarket.com — this is Polymarket's market
// content API, used only to surface "when does this resolve" to the UI.
export async function GET(
  req: NextRequest,
  { params }: { params: { slug: string } }
) {
  const { slug } = params;
  const key = `event:${slug}`;

  const cached = getCached<unknown>(key);
  if (cached) return NextResponse.json(cached);

  try {
    const url = `https://gamma-api.polymarket.com/events?slug=${encodeURIComponent(slug)}`;
    const res = await fetch(url, { headers: { "User-Agent": UA }, next: { revalidate: 0 } });
    if (!res.ok) throw new Error(`gamma-api ${res.status}`);
    const data = await res.json();
    const event = Array.isArray(data) ? data[0] : data;
    const result = {
      slug,
      startDate: event?.startDate ?? null,
      endDate: event?.endDate ?? null,
    };
    setCache(key, result, TTL);
    return NextResponse.json(result);
  } catch (err) {
    const stale = getStale<unknown>(key);
    if (stale) return NextResponse.json(stale);
    return NextResponse.json({ slug, startDate: null, endDate: null, error: String(err) }, { status: 200 });
  }
}
