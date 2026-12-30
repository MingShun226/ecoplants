import { ArrowUpRight } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { PlantImage } from "@/components/brand/plant-image";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { toMajor } from "@/lib/utils/format";
import { cn } from "@/lib/utils";
import { fromPriceSen, inStock, totalStock, type Product } from "@/types/catalog";

/**
 * One card across every grid context, sized by its slot via container queries.
 *
 * Frameless: the photograph is the card. It sits on the page with nothing
 * around it but a rounded corner, and the name, the botanical name and the
 * price are set underneath like a caption under a plate. On hover the
 * photograph eases closer and a "view" pill rises from its lower edge; on a
 * touch screen, where there is no hover, the pill is simply not there and the
 * whole card is still the link.
 *
 * Nothing summarises the plant's care here. Light, water, pet safety and
 * difficulty are filters on the listing and prose on the product page, which
 * is where someone is actually deciding.
 */
export function PlantCard({
  product,
  priority,
  className,
}: {
  product: Product;
  priority?: boolean;
  className?: string;
}) {
  const locale = useLocale() as Locale;
  const t = useTranslations("product");
  const ta = useTranslations("actions");
  const format = useFormatter();
  const tr = product.t[locale];

  const soldOut = !inStock(product);
  const stock = totalStock(product);
  const lowStock = !soldOut && stock <= 5;
  const multipleSizes = product.variants.length > 1;

  return (
    <article className={cn("@container group relative h-full", className)}>
      <Link
        href={`/plants/${tr.slug}`}
        className="flex h-full flex-col rounded-[1.25rem] focus-visible:outline-offset-4"
        aria-label={tr.name}
      >
        {/* Nothing is printed over the plant except what changes whether you
            can have it: the last few, or none. */}
        <div className="relative aspect-4/5 w-full overflow-hidden rounded-[1.25rem] bg-surface-sunken">
          <PlantImage
            product={product}
            priority={priority}
            sizes="(max-width: 768px) 50vw, (max-width: 1280px) 33vw, 25vw"
            className={cn(
              "transition-transform duration-[1200ms] ease-refined group-hover:scale-[1.06] motion-reduce:transition-none motion-reduce:group-hover:scale-100",
              soldOut && "opacity-60 saturate-50",
            )}
          />

          {lowStock ? (
            <span className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-surface/90 px-2.5 py-1 text-[11px] font-semibold text-ink-950 backdrop-blur-sm">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-warning" />
              {t("onlyLeft", { count: stock })}
            </span>
          ) : null}

          {/* The pill. Pointer-fine devices only: it is a hover affordance,
              and on a phone it would be a button that is not a button. */}
          <span
            aria-hidden="true"
            className={cn(
              "absolute inset-x-3 bottom-3 hidden translate-y-[140%] items-center justify-between rounded-full bg-surface/92 py-1.5 pl-4 pr-1.5 text-[13px] font-semibold text-ink-950 backdrop-blur-md",
              "transition-transform duration-500 ease-refined group-hover:translate-y-0 group-focus-within:translate-y-0",
              "[@media(hover:hover)]:flex",
            )}
          >
            {ta("viewDetails")}
            <span className="flex size-8 items-center justify-center rounded-full bg-[var(--shop-green)] text-ink-50">
              <ArrowUpRight className="size-4" />
            </span>
          </span>
        </div>

        {/* The caption: what it is called, what it is, what it costs. On a
            narrow card the price drops under the names instead of squeezing
            the name into three lines beside it. */}
        <div className="flex flex-1 flex-col gap-1.5 px-1 pt-3.5 sm:pt-4 @[15rem]:flex-row @[15rem]:items-start @[15rem]:justify-between @[15rem]:gap-3">
          <div className="min-w-0">
            <h3 className="font-display text-[17px] leading-[1.15] @[15rem]:text-[21px] @[20rem]:text-[24px]">
              <span className="link-draw pb-0.5">{tr.name}</span>
            </h3>
            <p className="mt-1 text-[12.5px] italic leading-snug text-text-tertiary @[15rem]:text-[13.5px]">
              {product.nameBotanical}
            </p>
          </div>

          {soldOut ? (
            <p className="shrink-0 text-[11px] font-semibold uppercase tracking-[0.12em] text-text-tertiary @[15rem]:pt-1">
              {ta("soldOut")}
            </p>
          ) : (
            <p className="numeric shrink-0 text-[15px] font-semibold text-ink-950 @[15rem]:pt-px @[15rem]:text-[17px]">
              {multipleSizes ? (
                <span className="text-[11px] font-normal text-text-tertiary">{t("from")} </span>
              ) : null}
              {format.number(toMajor(fromPriceSen(product)), "currency")}
            </p>
          )}
        </div>
      </Link>
    </article>
  );
}

export function PlantGrid({
  products,
  columns = 4,
  className,
}: {
  products: Product[];
  columns?: 3 | 4;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-6 sm:gap-y-12",
        columns === 3 ? "md:grid-cols-3" : "md:grid-cols-3 xl:grid-cols-4",
        className,
      )}
    >
      {products.map((product, i) => (
        <PlantCard key={product.id} product={product} priority={i < 4} />
      ))}
    </div>
  );
}
