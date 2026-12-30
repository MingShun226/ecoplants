import { ArrowRight, ArrowUpRight } from "lucide-react";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import Image, { getImageProps, type StaticImageData } from "next/image";
import { DisplayHeading } from "@/components/brand/display-heading";
import { PlantImage } from "@/components/brand/plant-image";
import { RuledEyebrow } from "@/components/brand/primitives";
import { categoryHref } from "@/lib/data/facets";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import {
  getCategories,
  getCategoryImages,
  getProducts,
  getProductsByCategory,
} from "@/lib/data/queries";
import { toMajor } from "@/lib/utils/format";
import leafLeft from "@/public/images/garden-foliage-left.webp";
import leafRight from "@/public/images/garden-foliage-right.webp";
import pathTall from "@/public/images/garden-path-tall.webp";
import pathWide from "@/public/images/garden-path.webp";
import vistaAll from "@/public/images/vista-all.webp";
import vistaFlowering from "@/public/images/vista-flowering.webp";
import vistaIndoor from "@/public/images/vista-indoor.webp";
import vistaOutdoor from "@/public/images/vista-outdoor.webp";
import { fromPriceSen, type Product } from "@/types/catalog";
import { GardenExperience, type GardenRoom } from "./garden-experience";

/** A room shows its plants one at a time; past this many, "see all" does it better. */
const ROOM_LIMIT = 10;

/**
 * What each arch looks onto, by category slug: a photograph of that part of
 * the nursery, wide, with its subject in the middle third so that it reads
 * both through a narrow arch and across the whole stage.
 *
 * A category added later has no photograph of its own. Its arch shows the
 * picture the shop owner gave the category, or failing that its first plant.
 */
const VISTAS: Record<string, StaticImageData> = {
  outdoor: vistaOutdoor,
  indoor: vistaIndoor,
  flowering: vistaFlowering,
  all: vistaAll,
};

/**
 * The server half of the garden: the hero's markup, and what is through each
 * arch.
 *
 * An arch exists for each category that has a plant in it today, in the order
 * the shop owner keeps them, and one more for the whole nursery. An empty
 * category has no arch: a way in that leads to nothing is worse than none,
 * and it appears by itself the day a plant is filed there.
 *
 * Everything a room says is worked out here — names in the reader's language,
 * prices through the formatter — so the client half carries no catalogue
 * logic and no message bundle.
 *
 * The photograph is two pictures of one path: a wide one, and a tall one for
 * a phone held upright, where the wide one would crop to bare paving. Both
 * vanish at their centre, which is what lets the camera walk in.
 */
export async function GardenSection({ product }: { product?: Product }) {
  const [t, tn, ta, tp] = await Promise.all([
    getTranslations("home"),
    getTranslations("nav"),
    getTranslations("actions"),
    getTranslations("product"),
  ]);
  const locale = (await getLocale()) as Locale;
  const format = await getFormatter();

  const [categories, everything, covers] = await Promise.all([
    getCategories(locale),
    getProducts(),
    getCategoryImages(),
  ]);

  const shelves = await Promise.all(
    categories
      .filter((c) => c.type === "plants")
      .map(async (c) => ({
        slug: c.slug,
        name: c.name,
        href: categoryHref(c.slug),
        seeAll: t("roomSeeAll", { name: c.name }),
        products: await getProductsByCategory(c.slug),
      })),
  );
  shelves.push({
    slug: "all",
    name: tn("allPlants"),
    href: "/plants",
    seeAll: ta("seeAll"),
    products: everything,
  });

  const rooms: GardenRoom[] = shelves
    .filter((shelf) => shelf.products.length > 0)
    .map((shelf) => {
      const shown = shelf.products.slice(0, ROOM_LIMIT);
      const plants = shown.map((p, i) => {
        const tr = p.t[locale];
        const image = p.images.find((img) => img.kind === "catalog") ?? p.images[0];
        return {
          id: p.id,
          name: tr.name,
          botanical: p.nameBotanical,
          tagline: tr.tagline,
          price: format.number(toMajor(fromPriceSen(p)), "currencyWhole"),
          hasRange: p.variants.length > 1,
          href: `/plants/${tr.slug}`,
          image: image ? { src: image.src, alt: image.alt } : null,
          position: t("roomPlant", { current: i + 1, total: shown.length }),
        };
      });
      return {
        slug: shelf.slug,
        name: shelf.name,
        href: shelf.href,
        count: t("vistaCount", { count: shelf.products.length }),
        openLabel: t("vistaOpen", { name: shelf.name }),
        seeAll: shelf.seeAll,
        scene:
          VISTAS[shelf.slug]?.src ??
          covers.get(shelf.slug) ??
          plants.find((p) => p.image)?.image?.src ??
          null,
        plants,
      };
    });

  // One <img>, two sources. It is the first thing painted, so it is fetched
  // eagerly and ahead of the rest.
  //
  // It is also the heaviest thing on the page: a path between two walls of
  // leaves does not compress. Quality 60 takes a quarter off it and the
  // difference does not show in foliage. The wide picture is asked for at the
  // full viewport, which is what it grows to. The tall one is asked for
  // narrower than that: on a phone at three pixels to the point the full width
  // would be 340 KB, for a picture that is in motion or under a scrim whenever
  // it is that large.
  const shared = {
    alt: t("heroPhotoAlt"),
    quality: 60,
    loading: "eager" as const,
    fetchPriority: "high" as const,
  };
  const {
    props: { srcSet: wideSet },
  } = getImageProps({ ...shared, sizes: "100vw", src: pathWide });
  const {
    props: { srcSet: tallSet, ...img },
  } = getImageProps({ ...shared, sizes: "72vw", src: pathTall });

  const tr = product?.t[locale];

  return (
    <GardenExperience
      rooms={rooms}
      labels={{
        back: t("roomBack"),
        rooms: t("roomRooms"),
        view: ta("viewDetails"),
        from: tp("from"),
        previous: ta("previous"),
        next: ta("next"),
      }}
      courtHead={
        <div className="g-court-head">
          <RuledEyebrow className="text-[var(--shop-butter)]" ruleClassName="bg-[var(--shop-butter)]/60">
            {t("vistasEyebrow")}
          </RuledEyebrow>
          <DisplayHeading lead={t("vistasHeading")} accent={t("vistasHeadingAccent")} size="md" />
          <p className="g-court-lead">{t("vistasLead")}</p>
        </div>
      }
    >
      <div className="g-hero container-page">
        <div className="g-intro">
          <span
            className="rise-in-lg inline-flex items-center gap-2.5 rounded-full border border-ink-950/15 bg-canvas/70 py-1.5 pl-2.5 pr-3.5 text-[12.5px] font-semibold tracking-[0.01em] text-ink-950"
            style={{ animationDelay: "0.05s" }}
          >
            <span aria-hidden="true" className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-[var(--shop-green)] opacity-60 motion-reduce:hidden" />
              <span className="relative inline-flex size-2 rounded-full bg-[var(--shop-green)]" />
            </span>
            {t("heroBadge")}
          </span>

          <h1 className="text-[clamp(2.35rem,1.2rem+4.1vw,4.75rem)] leading-[1.02] text-ink-950">
            <span className="line-mask">
              <span className="line-rise" style={{ animationDelay: "0.1s" }}>
                {t("heroTitle")}
              </span>
            </span>
            <span className="line-mask">
              <span className="display-accent line-rise" style={{ animationDelay: "0.22s" }}>
                {t("heroTitleAccent")}
              </span>
            </span>
          </h1>

          <p
            className="g-lead rise-in-lg text-[16.5px] leading-relaxed text-ink-800 md:text-[19px]"
            style={{ animationDelay: "0.42s" }}
          >
            {t("heroLead")}
          </p>

          <div className="rise-in-lg flex flex-wrap gap-3" style={{ animationDelay: "0.54s" }}>
            {rooms.length > 0 ? (
              <a
                href="#nursery"
                data-garden-enter=""
                className="sheen group inline-flex items-center gap-3 rounded-full bg-[var(--shop-green)] py-2 pl-7 pr-2 text-[15px] font-semibold text-ink-50 transition-colors duration-300 hover:bg-[var(--shop-green-deep)]"
              >
                {t("gateCta")}
                <span className="flex size-10 items-center justify-center rounded-full bg-ink-50 text-[var(--shop-green-deep)] transition-transform duration-500 ease-refined group-hover:translate-x-0.5">
                  <ArrowRight className="size-4" aria-hidden="true" />
                </span>
              </a>
            ) : null}
            <Link
              href="/plants"
              className="inline-flex items-center rounded-full border border-ink-950/25 bg-canvas/60 px-7 py-[15px] text-[15px] font-semibold text-ink-950 transition-colors duration-300 hover:border-ink-950 hover:bg-ink-950 hover:text-ink-50"
            >
              {t("heroCta")}
            </Link>
          </div>

          {rooms.length > 0 ? (
            <span className="g-cue rise-in-lg" style={{ animationDelay: "0.9s" }} aria-hidden="true">
              <i />
              {t("gateCue")}
            </span>
          ) : null}

          {/* The plant you can buy today, hung on the corner of the arch. It
              names a real product and links to it; with nothing in the
              catalogue it is simply absent. */}
          {product && tr ? (
            <div className="g-pick">
              <div className="rise-in-lg" style={{ animationDelay: "0.8s" }}>
                <Link
                  href={`/plants/${tr.slug}`}
                  className="float-slow group flex w-max items-center gap-3.5 rounded-[1.25rem] bg-surface/90 p-2 pr-4 shadow-overlay backdrop-blur-md transition-colors duration-300 hover:bg-surface"
                >
                  <span className="relative block h-[4.5rem] w-[3.6rem] shrink-0 overflow-hidden rounded-[0.9rem] bg-surface-sunken">
                    <PlantImage product={product} sizes="80px" />
                  </span>
                  <span className="flex flex-col">
                    <span className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-text-tertiary">
                      {t("featuredHeading")} {t("featuredHeadingAccent")}
                    </span>
                    <span className="mt-0.5 font-display text-[18px] leading-tight">{tr.name}</span>
                    <span className="numeric mt-0.5 text-[13.5px] font-semibold text-clay-700">
                      {format.number(toMajor(fromPriceSen(product)), "currencyWhole")}
                    </span>
                  </span>
                  <span
                    aria-hidden="true"
                    className="ml-1 flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--shop-green)] text-ink-50 transition-transform duration-500 ease-refined group-hover:rotate-45"
                  >
                    <ArrowUpRight className="size-4" />
                  </span>
                </Link>
              </div>
            </div>
          ) : null}
        </div>

        <div className="g-slot">
          <div className="g-clip">
            <picture>
              <source media="(min-width: 768px)" srcSet={wideSet} sizes="100vw" />
              {/* A plain <img> on purpose: its props are next/image's own, from getImageProps. */}
              <img {...img} srcSet={tallSet} alt={shared.alt} className="g-photo" />
            </picture>
            <Image
              src={leafLeft}
              alt=""
              aria-hidden="true"
              loading="eager"
              quality={60}
              sizes="(min-width: 768px) 36vw, 60vw"
              className="g-leaf g-leaf--l"
            />
            <Image
              src={leafRight}
              alt=""
              aria-hidden="true"
              loading="eager"
              quality={60}
              sizes="(min-width: 768px) 36vw, 60vw"
              className="g-leaf g-leaf--r"
            />
            <div className="g-shade" aria-hidden="true" />
          </div>
        </div>
      </div>
    </GardenExperience>
  );
}
