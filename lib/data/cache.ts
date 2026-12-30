import { unstable_cache } from "next/cache";

/**
 * Catalogue reads, kept between requests.
 *
 * Every storefront page needs the same four things — the plants, the
 * categories, their cover images and the shop settings — and they are the same
 * for every visitor. Without this, each render asked Supabase for all four
 * again: about a second per page on a good connection, and ten or more whenever
 * one of those connections stalled, because a page cannot be sent until its
 * slowest query returns.
 *
 * `unstable_cache` keeps the result across requests and refreshes it in the
 * background once it is older than `CATALOGUE_TTL`, so a visitor is never the
 * one waiting on the database. A refresh that fails leaves the last good copy
 * in place.
 *
 * It is the "previous model" API on purpose. `use cache` needs
 * `cacheComponents`, which is off in next.config.ts and changes how every route
 * in the app renders; this is the documented equivalent without that switch.
 *
 * Freshness: anything that changes what the shop shows — the admin panel, an
 * order holding stock — calls `revalidateStorefront()` (lib/data/revalidate.ts),
 * which drops these entries at once. The TTL only covers changes made outside
 * the app, such as an edit in the Supabase dashboard.
 */
export const CATALOGUE_TAG = "catalogue";

/** Seconds before a background refresh. Stale copies are served meanwhile. */
export const CATALOGUE_TTL = 60;

/**
 * `read` must throw when the database refuses or cannot be reached. A thrown
 * error is not stored; a fallback value returned from inside would be, and the
 * shop would then show an empty navigation for a minute after one bad request.
 */
export function sharedRead<Args extends unknown[], Result>(
  key: string,
  read: (...args: Args) => Promise<Result>,
): (...args: Args) => Promise<Result> {
  return unstable_cache(read, [key], { tags: [CATALOGUE_TAG], revalidate: CATALOGUE_TTL });
}
