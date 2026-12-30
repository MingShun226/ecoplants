import { ArrowLeft } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import Image from "next/image";
import authBackdrop from "@/public/images/auth-nursery.webp";
import { DisplayHeading } from "@/components/brand/display-heading";
import { Wordmark } from "@/components/brand/logo";
import { RuledEyebrow } from "@/components/brand/primitives";
import { AuthTabs } from "@/components/features/auth-tabs";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getSettings } from "@/lib/data/settings";
import { toMajor } from "@/lib/utils/format";

/**
 * The auth shell: the nursery on one side, the form on the other.
 *
 * Its own route group rather than living under `(storefront)` because these
 * screens want the full viewport — a header, a footer and a floating WhatsApp
 * button around a login form are three ways to leave.
 *
 * The point of the layout is that it **persists**. `/login` and `/signup` share
 * it, so moving between them swaps only the form: the photograph does not
 * reload, nothing reflows, and the transition is the card turning over
 * (see `template.tsx`). They stay separate routes so the back button and a
 * pasted link both behave.
 *
 * The photograph is a rounded panel set into the cream page, the same object
 * the landing page's hero is, so signing in still feels like the shop.
 */
export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const [t, ta, format, settings] = await Promise.all([
    getTranslations("account"),
    getTranslations("actions"),
    getFormatter(),
    getSettings(),
  ]);

  // Three facts a first-time visitor is weighing, each as a number and a noun.
  const stats = [
    { value: String(settings.guaranteeDays), label: t("statGuarantee") },
    {
      value: format.number(toMajor(settings.freeShippingThresholdSen), "currencyWhole"),
      label: t("statDelivery"),
    },
    { value: String(routing.locales.length), label: t("statLanguages") },
  ];

  return (
    <div className="flex min-h-dvh flex-col bg-canvas lg:h-dvh lg:flex-row lg:overflow-hidden">
      {/* ------------------------------------------------------------ brand */}
      {/* Hidden below `lg`, where it would cost the whole first screen: on a
          phone the panel stacks above the form and pushes every field under
          the fold. The compact header inside `main` carries the brand there. */}
      <aside className="hidden p-3 lg:block lg:h-full lg:w-[48%] xl:w-1/2">
        <div className="on-forest relative isolate flex h-full flex-col justify-between overflow-hidden rounded-[1.75rem] p-10 xl:p-12">
          {/* A bright nursery aisle, sunk into forest green from the bottom up
              so the headline has a dark ground, with a lighter wash at the top
              for the wordmark. The scrims guarantee the contrast; the
              photograph is free to be as bright as a nursery is. */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
            <Image
              src={authBackdrop}
              alt=""
              fill
              preload
              placeholder="blur"
              quality={82}
              sizes="(min-width: 1280px) 50vw, 48vw"
              className="settle-in object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[var(--shop-forest)] via-[var(--shop-forest)]/85 via-40% to-[var(--shop-forest)]/5" />
            <div className="absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-[var(--shop-forest)]/75 to-transparent" />
          </div>

          <Link
            href="/"
            className="flex w-fit items-center gap-2.5 text-text-primary transition-opacity hover:opacity-80"
          >
            {/* The height is not optional. `LeafMark` sizes itself with `h-full`,
                which resolves against nothing when no height is given, and the
                mark falls back to the intrinsic size of a 512px source. */}
            <Wordmark className="h-8 w-auto" />
          </Link>

          <div className="max-w-xl">
            <RuledEyebrow
              className="rise-in text-[var(--shop-butter)]"
              ruleClassName="bg-[var(--shop-butter)]"
            >
              {t("brandEyebrow")}
            </RuledEyebrow>
            <DisplayHeading
              as="h2"
              lead={t("brandHeadline")}
              accent={t("brandHeadlineAccent")}
              size="lg"
              className="rise-in mt-5"
            />
            <p className="rise-in mt-5 max-w-md text-[15.5px] leading-relaxed text-text-secondary">
              {t("brandBody")}
            </p>

            <dl className="rise-in mt-9 grid grid-cols-3 divide-x divide-ink-50/15 border-t border-ink-50/15 pt-6">
              {stats.map((stat) => (
                <div key={stat.label} className="flex flex-col px-5 first:pl-0 last:pr-0">
                  {/* Value first for the eye, label first for a screen reader. */}
                  <dt className="order-2 mt-1 text-[12px] leading-snug text-text-tertiary">
                    {stat.label}
                  </dt>
                  <dd className="numeric order-1 font-display text-[1.75rem] leading-none text-[var(--shop-butter)] xl:text-[2rem]">
                    {stat.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </aside>

      {/* ------------------------------------------------------------- form */}
      <main className="flex flex-1 flex-col px-6 py-5 sm:px-10 lg:min-h-0 lg:overflow-y-auto lg:px-14 lg:py-8">
        {/* One row: the way out on the left, the mark on the right. The
            wordmark is `lg:hidden` because above that the panel already
            carries it, and two wordmarks on one screen is one too many. */}
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/"
            className="group inline-flex h-10 w-fit items-center gap-2 rounded-full border border-border-subtle bg-surface pl-3 pr-4 text-[13px] font-medium text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary"
          >
            <ArrowLeft
              className="size-3.5 transition-transform duration-300 ease-refined group-hover:-translate-x-0.5"
              aria-hidden="true"
            />
            {ta("backToShop")}
          </Link>

          <Wordmark className="h-7 w-auto lg:hidden" />
        </div>

        {/* perspective lives on the parent; the turning face is in template.tsx */}
        <div className="flex flex-1 items-center justify-center [perspective:1600px]">
          <div className="w-full max-w-[26.5rem] py-9 lg:py-6">
            <AuthTabs />
            <div className="mt-9">{children}</div>
          </div>
        </div>
      </main>
    </div>
  );
}
