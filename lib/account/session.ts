import "server-only";

import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

/**
 * The signed-in customer.
 *
 * `getClaims()` rather than `getSession()`: the latter hands back whatever is
 * in the cookie, which the client can forge. `getClaims` verifies the token's
 * signature against the project's public key — locally, with the key fetched
 * once and kept — so it costs no round trip, where `getUser()` asked the auth
 * server on every page that wanted to know who was looking at it. It is the
 * same verification Postgres performs before applying RLS to the query below.
 *
 * A customer is an auth user **with a row in `customers`**, exactly as an admin
 * is one with a row in `admin_users`. The two are separate identities against
 * the same provider: a staff member signing in must not acquire a shopping
 * account, and a customer must never reach the panel (ADR 0006).
 */

export interface CustomerSession {
  id: string;
  phone: string;
  fullName: string | null;
  /** When the account was opened — the account page shows it as "member since". */
  createdAt: string;
}

async function fetchCustomer(): Promise<CustomerSession | null> {
  const supabase = await createClient();

  const { data: verified } = await supabase.auth.getClaims();
  const claims = verified?.claims;
  if (!claims?.sub) return null;

  const user = {
    id: claims.sub,
    phone: typeof claims.phone === "string" ? claims.phone : "",
  };

  const { data } = await supabase
    .from("customers")
    .select("id, full_name, phone, created_at")
    .eq("id", user.id)
    .maybeSingle();

  if (!data) return null;

  const row = data as {
    id: string;
    full_name: string | null;
    phone: string | null;
    created_at: string;
  };
  return {
    id: row.id,
    createdAt: row.created_at,
    // customers.phone carries the +; auth.users.phone does not.
    phone: row.phone ?? (user.phone ? `+${user.phone}` : ""),
    fullName: row.full_name,
  };
}

/**
 * Deduped per render pass. The header asks whether anyone is signed in on every
 * page; without this, a page that also renders the account area would verify
 * the same token twice against the auth server.
 */
export const getSessionCustomer = cache(fetchCustomer);
