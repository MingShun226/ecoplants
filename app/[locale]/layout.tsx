import type { Metadata, Viewport } from "next";
import { Instrument_Sans, Instrument_Serif, Zilla_Slab } from "next/font/google";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Toaster } from "@/components/ui/sonner";
import { LOCALE_HREFLANG, routing } from "@/i18n/routing";
import { getSettings } from "@/lib/data/settings";
import { isIndexable, siteUrl } from "@/lib/site-url";
import { AppProviders } from "./providers";
import "../globals.css";

/**
 * Three files of type, each with one job.
 *
 * Instrument Sans sets everything — interface, body copy and headings. One
 * variable file covers every weight, so a heading at 600 and a paragraph at 400
 * cost one download between them, where the previous pairing (a display serif
 * with three axes, plus a separate interface sans) cost three before any text
 * could settle into its real face.
 *
 * Instrument Serif is loaded in italic only and used for one thing: the accent
 * half of a headline ("…from the nursery *next door.*"). It was drawn as the
 * companion to the sans, so the change of voice is a change of style inside
 * one design rather than a second typeface arguing with the first.
 *
 * Neither carries CJK glyphs, so the stack in globals.css falls through to the
 * system faces (PingFang SC / Microsoft YaHei / Noto Sans CJK) for `zh`.
 */
const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-ui",
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: "italic",
  variable: "--font-accent-face",
  display: "swap",
  // Only ever a few words below a heading that is already painted in the sans,
  // so it is not worth a preload slot ahead of the hero photograph.
  preload: false,
});

/**
 * The wordmark, and only the wordmark.
 *
 * Its own face rather than the display one: the name beside the leaf is a fixed
 * piece of artwork that happens to be live text, and it should not be re-cast
 * every time the headings are. Zilla Slab's square feet hold at the sizes a
 * logo is actually worn — a phone header, a browser tab, a delivery label.
 * One weight, because the mark is only ever set in one.
 */
const zillaSlab = Zilla_Slab({
  subsets: ["latin"],
  weight: "500",
  variable: "--font-zilla",
  display: "swap",
});

/**
 * One screen wide, at the size it was drawn.
 *
 * `maximumScale` and `userScalable` are honoured by Android and by desktop
 * browsers, and deliberately ignored by iOS Safari since iOS 10 — Apple treats
 * pinch as an accessibility guarantee a site may not withdraw, and they are
 * right to. So this is not what stops the photo viewer being zoomed by the
 * browser: the viewer handles its own gestures with `touch-action: none`, which
 * works everywhere. This is for the rest of the page, where the intent is that
 * there is nothing to zoom into because nothing is cut off.
 */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "meta" });

  // hreflang across all three locales, unambiguous because every locale is
  // explicitly prefixed.
  const { guaranteeDays: days } = await getSettings();

  const languages = Object.fromEntries(
    routing.locales.map((l) => [LOCALE_HREFLANG[l], `/${l}`]),
  );

  return {
    metadataBase: siteUrl(),
    title: {
      default: t("homeTitle"),
      template: t("titleTemplate", { page: "%s" }),
    },
    description: t("homeDescription", { days }),
    alternates: { canonical: `/${locale}`, languages },
    openGraph: {
      title: t("homeTitle"),
      description: t("homeDescription", { days }),
      type: "website",
      locale: LOCALE_HREFLANG[locale],
    },
    // Preview deployments are public URLs. Indexing them competes with the
    // live site for the same content, so only production says yes.
    robots: { index: isIndexable(), follow: isIndexable() },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  // Required so localised routes can still render statically.
  setRequestLocale(locale);

  return (
    <html
      lang={LOCALE_HREFLANG[locale]}
      className={`${instrumentSans.variable} ${instrumentSerif.variable} ${zillaSlab.variable}`}
    >
      <body className="shop min-h-dvh antialiased">
        <NextIntlClientProvider>
          <AppProviders>{children}</AppProviders>
          <Toaster position="bottom-right" />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
