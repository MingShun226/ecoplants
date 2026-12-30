import Image, { type StaticImageData } from "next/image";
import { RuledEyebrow } from "@/components/brand/primitives";
import { Link } from "@/i18n/navigation";
import benches from "@/public/images/home-benches.webp";

/**
 * The banner that opens an inner page: forest green, with plants showing
 * through the right-hand side.
 *
 * It does for the catalogue and the other inner pages what the hero does for
 * the landing page — says where you are in one large line, with the stock in
 * view — at a third of the height, because on these pages the content below
 * is what the visitor came for.
 *
 * The photograph is masked to nothing before it reaches the copy, so the
 * heading always sits on plain green whatever the picture is. Entrances are
 * the same CSS keyframes the hero uses; nothing here needs script.
 */
export function PageIntro({
  crumbs,
  eyebrow,
  title,
  lead,
  image = benches,
  children,
}: {
  /** The trail after the home link. The last entry is the current page. */
  crumbs: { label: string; href?: string }[];
  eyebrow?: string;
  title: string;
  lead?: string;
  image?: StaticImageData;
  children?: React.ReactNode;
}) {
  return (
    <section className="px-3 pt-3 md:px-4">
      <div className="on-forest relative isolate overflow-hidden rounded-[1.5rem] md:rounded-[1.75rem]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 -z-10 w-[62%] opacity-55 [mask-image:linear-gradient(to_left,#000_18%,transparent_96%)] md:w-[54%] md:opacity-90"
        >
          <Image
            src={image}
            alt=""
            fill
            preload
            placeholder="blur"
            sizes="(min-width: 768px) 54vw, 62vw"
            className="settle-in object-cover"
          />
        </div>

        <div className="container-page py-9 md:py-14 lg:py-16">
          <nav
            aria-label="Breadcrumb"
            className="rise-in text-[11px] font-medium uppercase tracking-[0.16em] text-text-tertiary"
          >
            <ol className="flex flex-wrap items-center gap-2">
              <li>
                <Link href="/" className="transition-colors hover:text-text-primary">
                  EcoPlants
                </Link>
              </li>
              {crumbs.map((crumb, i) => (
                <li key={crumb.label} className="flex items-center gap-2">
                  <span aria-hidden="true">/</span>
                  {crumb.href && i < crumbs.length - 1 ? (
                    <Link
                      // Built from data, so typedRoutes cannot check it.
                      href={crumb.href as never}
                      className="transition-colors hover:text-text-primary"
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="text-text-secondary">{crumb.label}</span>
                  )}
                </li>
              ))}
            </ol>
          </nav>

          <div className="mt-8 flex max-w-2xl flex-col items-start gap-4 md:mt-12">
            {eyebrow ? (
              <RuledEyebrow
                className="rise-in text-[var(--shop-butter)]"
                ruleClassName="bg-[var(--shop-butter)]/70"
              >
                {eyebrow}
              </RuledEyebrow>
            ) : null}
            <h1 className="text-display-lg leading-[1.02]">
              <span className="line-mask">
                <span className="line-rise" style={{ animationDelay: "0.08s" }}>
                  {title}
                </span>
              </span>
            </h1>
            {lead ? (
              <p
                className="rise-in-lg max-w-xl text-[16px] leading-relaxed text-text-secondary md:text-[17px]"
                style={{ animationDelay: "0.3s" }}
              >
                {lead}
              </p>
            ) : null}
            {children}
          </div>
        </div>
      </div>
    </section>
  );
}
