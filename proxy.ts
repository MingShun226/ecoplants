import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { AUTH_DOMAIN } from "@/lib/account/phone";
import { routing } from "@/i18n/routing";

/**
 * Next.js 16 replaces `middleware.ts` with `proxy.ts`. This runs on every
 * matched request and stays deliberately thin: locale negotiation, plus the
 * Supabase session cookie refresh.
 *
 * The refresh has to happen here and nowhere else. Server Components cannot
 * write cookies, so an access token that expires mid-session would leave the
 * user silently signed out on their next navigation — the single most common
 * bug in this stack. The `getClaims()` call below is what triggers the rotation:
 * it looks redundant and is not.
 *
 * No authorisation decisions belong here. Route guards go in the layouts, where
 * they can read roles, with RLS backing them independently.
 */
const intl = createMiddleware(routing);

/** `/en/admin/orders` -> `/admin/orders`, for any locale. */
const LOCALE_PREFIXED_ADMIN = new RegExp(
  "^/(?:" + routing.locales.join("|") + ")(/admin(?:/.*)?)$",
);

/** `/en/account`, for any locale. */
const ACCOUNT = new RegExp("^/(" + routing.locales.join("|") + ")/account(?:/.*)?$");

export default async function proxy(request: NextRequest) {
  // The panel lives outside [locale], so `/en/admin` matches no route and fell
  // through to the root 404. It is the obvious thing to type when every other
  // URL on the site carries a locale, so it redirects to the real address
  // rather than punishing the guess. Permanent: the locale-prefixed form is
  // never correct for the panel.
  const misprefixed = request.nextUrl.pathname.match(LOCALE_PREFIXED_ADMIN);
  if (misprefixed) {
    const target = new URL(misprefixed[1], request.url);
    target.search = request.nextUrl.search;
    return NextResponse.redirect(target, 308);
  }

  const response = intl(request);

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  // The storefront renders fine without auth configured, so a missing env is a
  // no-op rather than a 500 on every route.
  if (!url || !key) return response;

  /*
   * Nobody signed in: nothing to refresh, so nothing to ask.
   *
   * Most visitors never sign in, and this function runs on every page and on
   * every link the browser prefetches. A session only exists if its cookie
   * does, so its absence is the whole answer and costs no Supabase client.
   */
  const hasSession = request.cookies
    .getAll()
    .some((cookie) => cookie.name.startsWith("sb-") && cookie.name.includes("-auth-token"));

  let email: string | undefined;

  if (hasSession) {
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet) => {
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    });

    /*
     * `getClaims()`, not `getUser()`.
     *
     * Both rotate an expired access token, which is the reason this call
     * exists. The difference is what they do with a live one: `getUser` asks
     * the auth server on every request; `getClaims` checks the token's
     * signature against the project's public key, which it fetches once and
     * keeps. This project signs with ES256, so a signed-in shopper's page views
     * and prefetches no longer each wait on a round trip to Supabase.
     *
     * It is the same check Postgres makes before applying RLS, so nothing here
     * trusts a token the database would refuse. If the project is ever moved
     * back to a shared secret, `getClaims` falls back to `getUser` by itself.
     */
    const { data } = await supabase.auth.getClaims();
    const claim = data?.claims.email;
    email = typeof claim === "string" ? claim : undefined;
  }

  // Send a signed-out visitor to the login page *here*, before the account
  // route renders anything.
  //
  // This is not the guard — `/account` still checks the session itself, and RLS
  // refuses the data regardless. It is here because the guard alone produces a
  // visible defect: the page has to render the storefront layout before it can
  // throw its redirect, so clicking the header's account icon flashed a header
  // and footer wrapped around an empty page. The header links to `/account`
  // unconditionally on purpose — reading the session there would opt all 42
  // prerendered product pages out of static rendering (ADR 0008) — so the
  // short-circuit belongs at the edge instead.
  /*
   * A signed-in staff member is not a signed-in shopper.
   *
   * `/account` needs a row in `customers`, and an admin has one in
   * `admin_users` instead — two separate identities against the same auth
   * provider (ADR 0006). Checking only for *a* user let anyone signed into the
   * panel through, so the page rendered the storefront layout, found no
   * customer, and threw its own redirect: exactly the flash of a header and
   * footer wrapped around nothing that this block exists to prevent, and the
   * commonest way to hit it, because the panel is open in the next tab.
   *
   * The two are told apart by the subdomain their auth email is keyed on, so
   * this costs no query at the edge. It stays a short-circuit, not the guard —
   * `/account` still checks for itself, and RLS refuses the data regardless.
   */
  const isCustomer = email?.endsWith(`@${AUTH_DOMAIN}`) ?? false;

  if (!isCustomer) {
    const account = request.nextUrl.pathname.match(ACCOUNT);
    if (account) {
      return NextResponse.redirect(new URL(`/${account[1]}/login`, request.url));
    }
  }

  return response;
}

export const config = {
  // `admin` is excluded deliberately: the panel is English-only and lives
  // outside the [locale] segment, so it must not be locale-negotiated. See
  // ADR 0006. Locale-prefixed admin paths (`/en/admin`) are NOT excluded —
  // they match this pattern and are redirected above.
  matcher: ["/((?!api|admin|_next|_vercel|.*\\..*).*)"],
};
