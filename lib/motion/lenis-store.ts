import type Lenis from "lenis";

/**
 * The page's smooth-scroll instance, for the few places that need to send the
 * page somewhere over a chosen time (the garden's "Step inside").
 *
 * `SmoothScroll` fills it in and empties it. It is null under reduced motion
 * and before the scroll bundle has loaded, and a caller must cope with that.
 */
export const lenisStore: { current: Lenis | null } = { current: null };
