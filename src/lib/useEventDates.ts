"use client";
import { useEffect, useState, useRef } from "react";

// Module-level cache so the same slug is never fetched twice across
// component instances/re-renders during a session.
const dateCache = new Map<string, string | null>();

/**
 * Given a list of event slugs, fetches (and caches) each unique slug's
 * resolution end date from /api/events/[slug], and returns a slug -> ISO
 * date map. Only fetches slugs not already known.
 */
export function useEventDates(slugs: string[]): Record<string, string | null> {
  const [, forceRender] = useState(0);
  const inFlight = useRef(new Set<string>());

  const uniqueKey = [...new Set(slugs.filter(Boolean))].sort().join(",");

  useEffect(() => {
    const unique = [...new Set(slugs.filter(Boolean))];
    const toFetch = unique.filter(s => !dateCache.has(s) && !inFlight.current.has(s));
    if (toFetch.length === 0) return;

    let cancelled = false;
    toFetch.forEach(s => inFlight.current.add(s));

    (async () => {
      // Fetch a handful at a time to avoid hammering the route
      const batch = toFetch.slice(0, 20);
      await Promise.all(
        batch.map(async (slug) => {
          try {
            const res = await fetch(`/api/events/${encodeURIComponent(slug)}`);
            const data = await res.json();
            dateCache.set(slug, data?.endDate ?? null);
          } catch {
            dateCache.set(slug, null);
          } finally {
            inFlight.current.delete(slug);
          }
        })
      );
      if (!cancelled) forceRender(n => n + 1);
    })();

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uniqueKey]);

  const result: Record<string, string | null> = {};
  for (const s of slugs) {
    if (s) result[s] = dateCache.get(s) ?? null;
  }
  return result;
}
