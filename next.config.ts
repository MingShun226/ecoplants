import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const nextConfig: NextConfig = {
  // Three locales across a catalogue of dynamic routes. Compile-time route
  // checking materially reduces broken-link defects.
  typedRoutes: true,

  // Cache Components stays off until the Supabase data layer lands. Turning it
  // on now would force Suspense boundaries around mock data that is about to be
  // replaced; the `use cache` call sites will be marked in lib/data when the
  // real queries arrive.
  // cacheComponents: true,

  images: {
    /*
     * WebP only. AVIF files are about a fifth smaller, but the encoder takes
     * half as long again, and that cost lands on whoever asks for an image
     * first — every size of every photograph, once per deploy. On a catalogue
     * page that was the difference between pictures arriving with the text and
     * arriving after it.
     */
    formats: ["image/webp"],
    // 82 for the photography that carries the brand, 75 as the general
    // default, 60 for thumbnails where nobody can tell.
    qualities: [60, 75, 82],
    /*
     * Two changes from the default list. No 3840 step: no source here is wider
     * than 2048px, so that size only re-encoded the original at full width for
     * 2x desktop screens. And a 1440 step: without it every laptop between
     * 1200 and 1920 pixels wide — most of them — was sent the 1920 file, which
     * for the hero photograph is half as large again as it needs.
     */
    deviceSizes: [640, 750, 828, 1080, 1200, 1440, 1920, 2048],
    /*
     * Keep an optimised image for a month instead of four hours. Every source
     * is immutable — static imports are content-hashed and uploads are stored
     * under a fresh UUID — so the only thing a short lifetime bought was
     * fetching and re-encoding the same file again, and a broken picture
     * whenever that fetch from storage timed out.
     */
    minimumCacheTTL: 2678400,
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co" }],
  },

  experimental: {
    optimizePackageImports: ["lucide-react", "motion"],

    /*
     * The uploads are prepared in the browser and arrive at a few hundred
     * kilobytes, so this is a backstop rather than the working limit.
     *
     * It exists because the default is 1 MB and both upload actions check for
     * 5 MB themselves. Anything between the two was refused by the framework
     * with a 500 before our code ran, so the message explaining the real limit
     * could never be shown — which is precisely how it failed. Matching the
     * two numbers means a file too big is now told so.
     */
    serverActions: { bodySizeLimit: "5mb" },
  },
};

export default withNextIntl(nextConfig);
