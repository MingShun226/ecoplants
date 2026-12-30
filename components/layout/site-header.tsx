import { Menu, Sprout } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { HeaderActions, type SearchEntry } from "@/components/layout/header-actions";
import { HeaderShell } from "@/components/layout/header-shell";
import { LocaleSwitcher } from "@/components/layout/locale-switcher";
import { LogoLink } from "@/components/layout/logo-link";
import { MobileNav } from "@/components/layout/mobile-nav";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { categoryHref } from "@/lib/data/facets";
import { getCategories, getProducts } from "@/lib/data/queries";
import { difficultyKeys, lightKeys, waterKeys } from "@/lib/data/facets";
import { fromPriceSen } from "@/types/catalog";

/**
 * Rendered on the server. The client islands are the scroll shell, the locale
 * switcher, the mobile sheet and the search/basket actions; the nav, guarantee
 * strip and wordmark all ship as static markup.
 */
export async function SiteHeader() {
  const tn = await getTranslations("nav");
  const th = await getTranslations("home");
  const tAttr = await getTranslations("attributes");
  const locale = (await getLocale()) as Locale;

  // Short labels in the bar, full names on the category pages themselves — a
  // nav that reads "Pet-Safe Plants" next to "Garden & Balcony" is a paragraph,
  // not a nav.
  /*
   * Four items, not seven.
   *
   * The bar used to carry every plant category. Two of them stopped earning
   * their place once the nursery focused on balcony and garden stock: "Indoor"
   * filters onto a list with almost nothing in it, and "Garden" filters onto
   * nearly everything — a nav item that narrows nothing is a nav item that
   * teaches a shopper the nav does not work.
   *
   * What is left is the catalogue, the two questions worth asking before
   * buying a plant, and the finder. Both filters remain on the listing itself,
   * where a shopper who wants them will look.
   */
  /*
   * The catalogue, then whatever categories the panel keeps, in its order.
   *
   * This was a hand-picked list of three. It is the table now, so deleting a
   * category in the panel takes it out of the bar and creating one puts it in
   * — which is the whole point of the panel being able to.
   *
   * "All plants" leads regardless: without it the bar offers filtered views of
   * the catalogue and no way to see the catalogue.
   */
  const navItems = [
    { href: "/plants", label: tn("allPlants") },
    ...(await getCategories(locale)).map((c) => ({
      href: categoryHref(c.slug),
      label: c.name,
    })),
  ];

  // The search index is built here so the client gets one flat, pre-localised
  // array instead of the whole catalogue. Matching spans every locale's name:
  // shoppers search across languages whichever locale they are browsing in.
  const index: SearchEntry[] = (await getProducts()).map((product) => {
    const tr = product.t[locale];
    return {
      id: product.id,
      name: tr.name,
      botanical: product.nameBotanical,
      slug: tr.slug,
      meta: `${tAttr(lightKeys[product.attributes.light])} · ${tAttr(waterKeys[product.attributes.water])}`,
      fromSen: fromPriceSen(product),
      haystack: [
        product.nameBotanical,
        product.t.en.name,
        product.t.ms.name,
        product.t.zh.name,
        tr.tagline,
        product.categorySlug,
        tAttr(lightKeys[product.attributes.light]),
        tAttr(waterKeys[product.attributes.water]),
        tAttr(difficultyKeys[product.attributes.difficulty]),
        product.attributes.petSafe ? "pet safe pet-safe cat dog selamat haiwan 宠物" : "",
      ]
        .join(" ")
        .toLowerCase(),
    };
  });

  // What makes this shop different, in three short claims. On a narrow
  // desktop only the first fits beside the language menu.
  const strip = (
    <div className="container-page flex items-center justify-between gap-6 py-1.5">
      <p className="flex items-center gap-x-6 text-[12px] font-medium tracking-[0.01em] text-ink-50/90">
        <span className="flex items-center gap-2">
          <Sprout className="size-3.5 text-[var(--shop-butter)]" aria-hidden="true" />
          {th("stripA")}
        </span>
        <span className="hidden lg:inline">{th("stripB")}</span>
        <span className="hidden xl:inline">{th("stripC")}</span>
      </p>
      <LocaleSwitcher className="text-ink-50/80 hover:text-ink-50" />
    </div>
  );

  return (
    <HeaderShell strip={strip}>
      <div className="container-page flex h-16 items-center justify-between gap-6 md:h-[4.5rem]">
        <div className="flex items-center gap-3 lg:hidden">
          <Sheet>
            <SheetTrigger
              aria-label={tn("openMenu")}
              className="-ml-2 flex size-10 items-center justify-center rounded-full"
            >
              <Menu className="size-5" aria-hidden="true" />
            </SheetTrigger>
            <SheetContent side="left" className="w-[min(19rem,86vw)] p-0">
              <MobileNav items={navItems} />
            </SheetContent>
          </Sheet>
        </div>

        <LogoLink />

        {/* Quiet nav: no capsule chrome, just spaced links with a hairline
            underline that draws in on hover. Reads cleanly over both the dark
            hero and the solid bar. */}
        <nav aria-label="Primary" className="hidden flex-1 justify-center lg:flex">
          <ul className="flex items-center gap-8 xl:gap-10">
            {[...navItems, { href: "/quiz", label: tn("quiz") }].map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="relative block py-2 text-[14.5px] font-medium text-text-secondary transition-colors duration-300 ease-refined after:absolute after:inset-x-0 after:bottom-0.5 after:h-px after:origin-right after:scale-x-0 after:bg-[var(--shop-green)] after:transition-transform after:duration-500 after:ease-refined hover:text-text-primary hover:after:origin-left hover:after:scale-x-100"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <HeaderActions index={index} />
      </div>
    </HeaderShell>
  );
}
