import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Anonymous client for public catalogue reads.
 *
 * Deliberately NOT the cookie-bound server client. Calling `cookies()` opts the
 * whole route out of static rendering, and the catalogue is the same for
 * everyone — turning 42 prerendered product pages into 42 per-request renders
 * to read data that carries no session would be a strange trade.
 *
 * RLS still applies: this connects as `anon`, which can read active products
 * and nothing else. The key is public by design.
 */
// Annotated rather than inferred: `ReturnType<typeof createClient>` resolves
// the generic parameters to their defaults, which narrows `rpc()` arguments to
// `never` and makes every stored-procedure call a type error.
let cached: SupabaseClient | null = null;

/**
 * Reads that give up and try again instead of hanging.
 *
 * Node waits ten seconds for a connection that is never answered, and a page
 * waits for its slowest query — so one dropped packet used to be a ten-second
 * page. A read that has not answered in four seconds is abandoned and sent
 * once more on a fresh connection, which almost always answers at once.
 *
 * GET and HEAD only. The RPCs that place or confirm an order go through this
 * client too and are sent exactly once, untouched: repeating one of those is
 * how a customer is charged twice.
 */
const READ_TIMEOUTS_MS = [4000, 8000];

const boundedFetch: typeof fetch = async (input, init) => {
  const method = (init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
  if (method !== "GET" && method !== "HEAD") return fetch(input, init);

  for (let attempt = 0; ; attempt++) {
    const timeout = AbortSignal.timeout(READ_TIMEOUTS_MS[attempt]);
    const signal = init?.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
    try {
      return await fetch(input, { ...init, signal });
    } catch (error) {
      // The caller's own abort is not ours to retry.
      if (init?.signal?.aborted || attempt + 1 >= READ_TIMEOUTS_MS.length) throw error;
    }
  }
};

export function createPublicClient(): SupabaseClient {
  if (cached) return cached;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error(
      "createPublicClient: NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY must be set. " +
        "Copy them into .env.local — see README.",
    );
  }

  cached = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: boundedFetch },
  });
  return cached;
}
