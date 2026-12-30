import { ArrowRight, Package, Sprout, Truck } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import Image from "next/image";
import { RuledEyebrow } from "@/components/brand/primitives";
import { ProfileForm, SignOutButton } from "@/components/features/auth-forms";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import type { MyOrder } from "@/lib/account/orders";
import { formatPhone } from "@/lib/account/phone";
import type { CustomerSession } from "@/lib/account/session";
import { toMajor } from "@/lib/utils/format";
import { cn } from "@/lib/utils";
import benches from "@/public/images/home-benches.webp";

/** Orders that are finished one way or another; everything else is in motion. */
const CLOSED = ["delivered", "cancelled", "refunded"];

/** Orders that never became a purchase, so they are left out of "spent". */
const VOID = ["cancelled", "refunded"];

/**
 * The account page, as a view of data it is given.
 *
 * Split from `account/page.tsx` so the page is only the guard and the two
 * reads, and this is only layout: who you are in a banner, what you have
 * ordered in the wide column, and your details beside it.
 */
export async function AccountView({
  customer,
  orders,
}: {
  customer: CustomerSession;
  orders: MyOrder[];
}) {
  const [t, ta, format] = await Promise.all([
    getTranslations("account"),
    getTranslations("actions"),
    getFormatter(),
  ]);

  const money = (sen: number) => format.number(toMajor(sen), "currency");
  const open = orders.filter((o) => !CLOSED.includes(o.status));
  const spentSen = orders
    .filter((o) => !VOID.includes(o.status))
    .reduce((sum, o) => sum + o.totalSen, 0);

  const stats = [
    { label: t("statOrders"), value: String(orders.length) },
    { label: t("statOpen"), value: String(open.length) },
    { label: t("statSpent"), value: money(spentSen) },
  ];

  return (
    <div className="pb-[var(--spacing-section)]">
      {/* ----------------------------------------------------------- banner */}
      {/* The same forest banner the catalogue opens with, carrying the three
          things that identify the account — who, which number, since when —
          and the three numbers that summarise it. */}
      <section className="px-3 pt-3 md:px-4">
        <div className="on-forest relative isolate overflow-hidden rounded-[1.5rem] md:rounded-[1.75rem]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 -z-10 w-[62%] opacity-40 [mask-image:linear-gradient(to_left,#000_12%,transparent_94%)] md:w-[50%] md:opacity-80"
          >
            <Image
              src={benches}
              alt=""
              fill
              preload
              placeholder="blur"
              sizes="(min-width: 768px) 50vw, 62vw"
              className="settle-in object-cover"
            />
          </div>

          <div className="container-page py-9 md:py-12 lg:py-14">
            <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-5">
              <div className="min-w-0">
                <RuledEyebrow
                  className="rise-in text-[var(--shop-butter)]"
                  ruleClassName="bg-[var(--shop-butter)]"
                >
                  {t("myAccount")}
                </RuledEyebrow>
                <h1 className="mt-5 text-display-md leading-[1.04]">
                  <span className="line-mask">
                    <span className="line-rise">
                      {t("greeting", { name: customer.fullName ?? formatPhone(customer.phone) })}
                    </span>
                  </span>
                </h1>
                <p className="rise-in mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14.5px] text-text-secondary">
                  <span className="numeric">{formatPhone(customer.phone)}</span>
                  <span aria-hidden="true" className="text-text-tertiary">
                    ·
                  </span>
                  <span>
                    {t("memberSince", {
                      date: format.dateTime(new Date(customer.createdAt), {
                        month: "long",
                        year: "numeric",
                        timeZone: "Asia/Kuala_Lumpur",
                      }),
                    })}
                  </span>
                </p>
              </div>

              <SignOutButton className="inline-flex h-10 items-center rounded-full border border-ink-50/25 bg-[var(--shop-forest)]/40 px-5 text-[13.5px] font-semibold text-ink-50 backdrop-blur-sm transition-colors hover:bg-ink-50 hover:text-[var(--shop-forest)]" />
            </div>

            <dl className="rise-in mt-9 grid max-w-2xl grid-cols-3 divide-x divide-ink-50/15 border-t border-ink-50/15 pt-6 md:mt-12">
              {stats.map((stat) => (
                <div key={stat.label} className="flex min-w-0 flex-col px-3.5 first:pl-0 last:pr-0 md:px-7">
                  {/* Value first for the eye, label first for a screen reader. */}
                  <dt className="order-2 mt-1.5 text-[12.5px] leading-snug text-text-tertiary">
                    {stat.label}
                  </dt>
                  <dd className="numeric order-1 font-display text-[1.125rem] leading-none text-[var(--shop-butter)] sm:text-[1.5rem] md:text-[2rem]">
                    {stat.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* Orders carry the page, so they get the width. Details are reference
          material and sit beside them rather than under.  `grid-cols-1` is
          `minmax(0, 1fr)`: without it the single column on a phone grows to
          fit its longest unbroken line and the page scrolls sideways. */}
      <div className="container-page mt-10 grid grid-cols-1 gap-10 md:mt-14 lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-12 xl:gap-16">
        <section>
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="text-[clamp(1.5rem,1.2rem+1vw,2rem)]">{t("ordersTitle")}</h2>
            {orders.length > 0 ? (
              <p className="text-[13.5px] text-text-tertiary">
                {open.length > 0 ? t("ordersOpen", { count: open.length }) : t("ordersAllDone")}
              </p>
            ) : null}
          </div>

          {orders.length === 0 ? (
            <div className="mt-6 flex flex-col items-center rounded-[1.5rem] border border-border-subtle bg-surface px-6 py-14 text-center md:py-16">
              <span className="flex size-14 items-center justify-center rounded-full bg-[var(--shop-sage)] text-[var(--shop-green-deep)]">
                <Sprout className="size-6" aria-hidden="true" />
              </span>
              <p className="mt-6 font-display text-xl">{t("ordersEmpty")}</p>
              <p className="mx-auto mt-2 max-w-sm text-[14.5px] leading-relaxed text-text-secondary">
                {t("ordersEmptyBody")}
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Button asChild size="lg">
                  <Link href="/plants">{ta("shopPlants")}</Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link href="/quiz">{t("ordersEmptyQuiz")}</Link>
                </Button>
              </div>
            </div>
          ) : (
            <ul className="mt-6 flex flex-col gap-3">
              {orders.map((o) => {
                const closed = CLOSED.includes(o.status);
                const voided = VOID.includes(o.status);
                return (
                  <li key={o.id}>
                    <Link
                      href={`/order/${o.id}`}
                      className="group flex items-center gap-4 rounded-[1.25rem] border border-border-subtle bg-surface p-4 transition-[border-color,box-shadow] duration-300 ease-refined hover:border-[var(--shop-green)] hover:shadow-[0_14px_34px_-22px_oklch(0.3_0.06_152/0.6)] sm:gap-5 sm:p-5"
                    >
                      <span
                        className={cn(
                          "flex size-12 shrink-0 items-center justify-center rounded-2xl",
                          closed
                            ? "bg-surface-sunken text-text-tertiary"
                            : "bg-[var(--shop-sage)] text-[var(--shop-green-deep)]",
                        )}
                      >
                        {o.trackingNo && !closed ? (
                          <Truck className="size-5" aria-hidden="true" />
                        ) : (
                          <Package className="size-5" aria-hidden="true" />
                        )}
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15.5px] font-semibold">
                          {o.summary}
                        </span>
                        <span className="numeric mt-0.5 block text-[13px] text-text-tertiary">
                          {o.orderNo} ·{" "}
                          {format.dateTime(new Date(o.placedAt), {
                            dateStyle: "medium",
                            timeZone: "Asia/Kuala_Lumpur",
                          })}
                        </span>
                        {o.trackingNo ? (
                          <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-surface-sunken px-2.5 py-1 text-[12px] text-text-secondary">
                            <Truck className="size-3.5" aria-hidden="true" />
                            <span className="numeric">{o.trackingNo}</span>
                            {o.courier ? (
                              <span className="text-text-tertiary">· {o.courier}</span>
                            ) : null}
                          </span>
                        ) : null}
                      </span>

                      <span className="flex shrink-0 flex-col items-end gap-1.5 text-right">
                        <span className="numeric text-[15.5px] font-semibold">
                          {money(o.totalSen)}
                        </span>
                        {/* The status as the database names it. In motion is
                            green, finished is quiet, undone is terracotta. */}
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.1em]",
                            voided
                              ? "bg-clay-100 text-clay-800"
                              : closed
                                ? "bg-surface-sunken text-text-secondary"
                                : "bg-[var(--shop-sage)] text-[var(--shop-green-deep)]",
                          )}
                        >
                          {o.status.replace(/_/g, " ")}
                        </span>
                      </span>

                      <ArrowRight
                        className="hidden size-4 shrink-0 text-text-tertiary transition-transform duration-300 ease-refined group-hover:translate-x-1 group-hover:text-[var(--shop-green)] sm:block"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <aside className="flex flex-col gap-5 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-[1.5rem] border border-border-subtle bg-surface p-6 md:p-7">
            <h2 className="text-xl">{t("profileTitle")}</h2>
            <div className="mt-6">
              <ProfileForm fullName={customer.fullName ?? ""} />
            </div>

            <dl className="mt-7 border-t border-border-subtle pt-6">
              <dt className="text-[13px] font-semibold">{t("phone")}</dt>
              <dd className="numeric mt-2 flex h-12 items-center rounded-[0.875rem] bg-surface-sunken px-4 text-[15px] text-text-secondary">
                {formatPhone(customer.phone)}
              </dd>
              <dd className="mt-2.5 text-[12.5px] leading-relaxed text-text-tertiary">
                {t("phoneLocked")}
              </dd>
            </dl>
          </div>

          <p className="rounded-[1.25rem] bg-surface-sunken px-5 py-4 text-[13px] leading-relaxed text-text-secondary">
            {t("unverifiedNote")}
          </p>
        </aside>
      </div>
    </div>
  );
}
