import { ArrowUpRight } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import Image from "next/image";
import { Wordmark } from "@/components/brand/logo";
import { WhatsAppIcon } from "@/components/brand/primitives";
import { LocaleSwitcher } from "@/components/layout/locale-switcher";
import { categoryHref } from "@/lib/data/facets";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getCategories } from "@/lib/data/queries";
import { getSettings, whatsappUrl } from "@/lib/data/settings";
import foliage from "@/public/images/auth-foliage.webp";

/**
 * The footer: the page closing on forest green.
 *
 * Every page ends on the same dark ground, so the cream body reads as a sheet
 * laid on something. Foliage shows faintly through the right-hand side, and
 * the name is set very large along the bottom edge, cut off by it — lettering
 * as a texture, hidden from assistive technology because the wordmark above
 * already says it.
 */
export async function SiteFooter() {
  const settings = await getSettings();
  const t = await getTranslations("footer");
  const tn = await getTranslations("nav");
  const tw = await getTranslations("whatsapp");
  const locale = (await getLocale()) as Locale;

  const columns = [
    {
      heading: t("shopHeading"),
      // The same list the header builds, from the same table: the catalogue,
      // then whatever categories the panel keeps. It used to be written out by
      // hand, and three of the five entries pointed at categories that no
      // longer existed.
      links: [
        { href: "/plants", label: tn("allPlants") },
        ...(await getCategories(locale)).map((c) => ({
          href: categoryHref(c.slug),
          label: c.name,
        })),
      ],
    },
    {
      heading: t("helpHeading"),
      links: [
        { href: "/delivery", label: t("delivery") },
        // The guarantee is the returns policy: a replacement, not a refund.
        { href: "/guarantee", label: t("returns") },
        { href: "/faq", label: t("faq") },
        { href: "/contact", label: tn("contact") },
      ],
    },
    {
      heading: t("learnHeading"),
      links: [
        { href: "/quiz", label: tn("quiz") },
        { href: "/care", label: t("careGuides") },
        // Sections of the one care page; the ids are set in care/page.tsx.
        { href: "/care#watering", label: t("watering") },
        { href: "/care#pet-safety", label: t("petSafety") },
        { href: "/about", label: tn("about") },
      ],
    },
    {
      heading: t("legalHeading"),
      links: [
        { href: "/terms", label: t("terms") },
        { href: "/privacy", label: t("privacy") },
      ],
    },
  ];

  return (
    <footer className="on-forest relative isolate mt-auto overflow-hidden">
      {/* Foliage, sunk almost to nothing and masked so it never sits under
          the link columns' text at any strength that matters. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 -z-10 w-[min(46rem,70%)] opacity-40 [mask-image:linear-gradient(to_left,#000_0%,transparent_92%)]"
      >
        <Image src={foliage} alt="" fill sizes="46rem" className="object-cover" />
      </div>

      <div className="container-page pb-10 pt-14 md:pt-24">
        <div className="grid gap-12 lg:grid-cols-[1.35fr_2.65fr] lg:gap-16">
          <div className="flex flex-col items-start gap-6">
            <Wordmark className="h-9 w-auto" />
            <p className="max-w-sm text-[15px] leading-relaxed text-text-secondary">
              {t("tagline")}
            </p>
            <a
              href={whatsappUrl(settings.whatsappNumber, tw("greeting"))}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-2.5 rounded-full bg-ink-50 py-3 pl-4 pr-5 text-sm font-semibold text-ink-950 transition-colors duration-300 hover:bg-[var(--shop-butter)]"
            >
              <WhatsAppIcon className="size-4" />
              {t("chatWithUs")}
              <ArrowUpRight
                className="size-4 transition-transform duration-300 ease-refined group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </a>
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-4 sm:gap-8">
            {columns.map((column) => (
              <div key={column.heading}>
                {/* A directory label, not a display heading. Explicitly the
                    sans: it would otherwise inherit the display face from the
                    h2 rule. */}
                <h2 className="font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-text-tertiary">
                  {column.heading}
                </h2>
                {/* `inline-block` plus vertical padding, rather than a bigger
                    gap: the padding belongs to the link, so it is part of what
                    you can tap. */}
                <ul className="mt-4 flex flex-col gap-0.5">
                  {column.links.map((link) => (
                    <li key={link.href}>
                      {/* Not prefetched. The footer is on every page and holds
                          some sixteen links; fetching each of them whenever it
                          scrolls into view was that many requests nobody asked
                          for — and the ones that matter are already fetched
                          from the header. */}
                      <Link
                        href={link.href}
                        prefetch={false}
                        className="link-draw inline-block py-1.5 text-[14.5px] text-text-secondary transition-colors hover:text-text-primary"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-5 border-t border-border-subtle pt-7 text-xs leading-relaxed text-text-tertiary md:mt-20 lg:flex-row lg:items-center lg:justify-between">
          <p className="max-w-2xl">{t("rights", { year: new Date().getFullYear() })}</p>
          <div className="flex shrink-0 flex-wrap items-center gap-x-6 gap-y-2">
            <p>{t("payments")}</p>
            <LocaleSwitcher className="px-0 text-text-secondary hover:text-text-primary" />
          </div>
        </div>
      </div>

      {/* The name as texture. The line box is shorter than the letters, so the
          bottom edge of the footer cuts through them. */}
      <p
        aria-hidden="true"
        className="pointer-events-none -mb-[0.2em] select-none whitespace-nowrap text-center font-wordmark text-[clamp(4.5rem,19.5vw,21rem)] font-medium leading-[0.78] tracking-[-0.03em] text-ink-50/[0.055]"
      >
        EcoPlants
      </p>
    </footer>
  );
}
