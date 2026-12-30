import { ArrowRight, Sprout } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import Image from "next/image";
import { DisplayHeading } from "@/components/brand/display-heading";
import { RuledEyebrow, WhatsAppIcon } from "@/components/brand/primitives";
import { GardenSection } from "@/components/features/garden/garden-section";
import { PlantCard } from "@/components/features/plant-card";
import { RevealSection } from "@/components/features/reveal-section";
import { ClipReveal } from "@/components/motion/clip-reveal";
import { Marquee } from "@/components/motion/marquee";
import { Parallax } from "@/components/motion/parallax";
import { ScrubText } from "@/components/motion/scrub-text";
import { StickySteps } from "@/components/motion/sticky-steps";
import { ZoomOut } from "@/components/motion/zoom-out";
import { Link } from "@/i18n/navigation";
import { getFeaturedProducts } from "@/lib/data/queries";
import { quizQuestions } from "@/lib/data/quiz";
import { getSettings, whatsappUrl } from "@/lib/data/settings";
import packing from "@/public/images/hero-packing.webp";
import benches from "@/public/images/home-benches.webp";
import delivery from "@/public/images/home-delivery.webp";
import interior from "@/public/images/home-interior.webp";
import picking from "@/public/images/home-pick.webp";
import macroBougainvillea from "@/public/images/macro-bougainvillea.webp";
import macroMonstera from "@/public/images/macro-monstera.webp";
import macroWide from "@/public/images/macro-wide.webp";

/**
 * The landing page.
 *
 * Seven movements, each with one job and one piece of motion:
 *
 *   1. The garden   — what the shop is, and the way in. The hero is a gate:
 *                     scrolling walks through it to a court of arches, one
 *                     for each kind of plant, and each arch is walked through
 *                     into a room where its plants are shown one at a time.
 *   2. Claims       — the three promises, passing by as a marquee.
 *   3. Statement    — why this shop is different, inked in as it is read,
 *                     beside the plants themselves.
 *   4. Featured     — what can be bought today.
 *   5. How it works — the order's journey, on forest green, told by scrolling
 *                     past a photograph that holds still.
 *   6. Close-ups    — the look back: one leaf filling the screen, pulled away
 *                     from until it is one of three.
 *   7. Plant finder — the way in for someone who has not decided.
 *
 * The colour is cream, forest green and terracotta, and nothing else: the
 * photographs are where the rest of the colour comes from.
 */
export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const settings = await getSettings();

  const t = await getTranslations("home");
  const ta = await getTranslations("actions");
  const tn = await getTranslations("nav");
  const tw = await getTranslations("whatsapp");

  const featured = await getFeaturedProducts(8);

  const steps = [
    { title: t("how1Title"), body: t("how1Body"), image: picking },
    { title: t("how2Title"), body: t("how2Body"), image: packing },
    { title: t("how3Title"), body: t("how3Body"), image: delivery },
  ];

  return (
    <>
      <GardenSection product={featured[0]} />

      {/* ----------------------------------------------------------- Claims */}
      <section aria-label={t("trustHeading")} className="border-b border-border-subtle py-5 md:py-7">
        <Marquee
          items={[t("stripA"), t("stripB"), t("stripC")]}
          duration={54}
          itemClassName="font-display text-[clamp(1.35rem,1rem+1.5vw,2.25rem)] leading-none text-[var(--shop-green-deep)]"
          separator={<Sprout className="size-5 text-clay-600 md:size-6" strokeWidth={1.6} />}
        />
      </section>

      {/* -------------------------------------------------------- Statement */}
      <section className="container-page section-y-lg">
        <div className="grid items-center gap-14 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7 lg:pr-6">
            <RevealSection>
              <RuledEyebrow>{t("statementEyebrow")}</RuledEyebrow>
            </RevealSection>
            <ScrubText
              text={t("statement")}
              className="mt-7 font-display text-[clamp(1.7rem,1.05rem+2.5vw,3.3rem)] leading-[1.14] tracking-[-0.018em] text-ink-950"
            />
            <RevealSection className="mt-9">
              <Link
                href="/plants"
                className="group inline-flex items-center gap-2.5 text-[15px] font-semibold text-[var(--shop-green-deep)]"
              >
                <span className="link-draw pb-1">{ta("shopPlants")}</span>
                <ArrowRight
                  className="size-4 transition-transform duration-500 ease-refined group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </RevealSection>
          </div>

          {/* Two photographs at two depths: the benches drift one way inside
              their frame, the packing bench rides over the corner. Both are
              decorative — the sentence beside them is the content. */}
          <div className="relative lg:col-span-5" aria-hidden="true">
            <ClipReveal className="rounded-[1.5rem]">
              <Parallax className="aspect-[4/5] w-full" travel={9}>
                <Image
                  src={benches}
                  alt=""
                  fill
                  placeholder="blur"
                  sizes="(min-width: 1024px) 38vw, 92vw"
                  className="object-cover"
                />
              </Parallax>
            </ClipReveal>
            <div className="absolute -bottom-8 -left-3 w-[44%] sm:-left-8 lg:-bottom-10 lg:-left-14">
              <ClipReveal
                from="left"
                delay={0.25}
                className="rounded-[1.25rem] shadow-overlay ring-[6px] ring-canvas"
              >
                <div className="relative aspect-square w-full">
                  <Image
                    src={packing}
                    alt=""
                    fill
                    placeholder="blur"
                    sizes="(min-width: 1024px) 17vw, 40vw"
                    className="object-cover"
                  />
                </div>
              </ClipReveal>
            </div>
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------- Featured */}
      {featured.length > 0 ? (
        <section className="bg-surface-sunken section-y">
          <div className="container-page">
            <RevealSection className="mb-9 flex flex-wrap items-end justify-between gap-x-8 gap-y-5 md:mb-12">
              <div className="flex flex-col gap-4">
                <RuledEyebrow>{t("newEyebrow")}</RuledEyebrow>
                <DisplayHeading
                  lead={t("featuredHeading")}
                  accent={t("featuredHeadingAccent")}
                  size="md"
                />
              </div>
              <Link
                href="/plants"
                className="group inline-flex items-center gap-2.5 rounded-full border border-ink-950/20 py-2 pl-5 pr-2 text-[14.5px] font-semibold transition-colors duration-300 hover:border-ink-950 hover:bg-ink-950 hover:text-ink-50"
              >
                {ta("seeAll")}
                <span className="flex size-8 items-center justify-center rounded-full bg-ink-950 text-ink-50 transition-colors duration-300 group-hover:bg-ink-50 group-hover:text-ink-950">
                  <ArrowRight className="size-4" aria-hidden="true" />
                </span>
              </Link>
            </RevealSection>

            <div
              className={`grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-6 sm:gap-y-12 md:grid-cols-3 ${featured.length > 3 ? "xl:grid-cols-4" : ""}`}
            >
              {featured.slice(0, 8).map((item, i) => (
                <RevealSection key={item.id} delay={(i % 4) * 0.08}>
                  <PlantCard product={item} priority={i < 2} />
                </RevealSection>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* ----------------------------------------------------- How it works */}
      <section className="on-forest section-y-lg">
        <div className="container-page">
          <RevealSection className="mb-12 flex max-w-4xl flex-col gap-5 lg:mb-16">
            <RuledEyebrow
              className="text-[var(--shop-butter)]"
              ruleClassName="bg-[var(--shop-butter)]/70"
            >
              {t("howEyebrow")}
            </RuledEyebrow>
            <DisplayHeading lead={t("howHeading")} accent={t("howHeadingAccent")} size="lg" />
          </RevealSection>

          <StickySteps steps={steps} />
        </div>
      </section>

      {/* -------------------------------------------------------- Close-ups */}
      {/* The look back. One spray of thuja fills the screen; scrolling pulls
          away from it until it is the middle of three. Decorative: the
          pictures carry no alt text, and the caption is not a heading. */}
      <ZoomOut
        caption={
          <DisplayHeading
            as="p"
            lead={t("closeHeading")}
            accent={t("closeHeadingAccent")}
            size="xl"
            className="font-display"
          />
        }
        left={
          <Image
            src={macroBougainvillea}
            alt=""
            fill
            placeholder="blur"
            sizes="(min-width: 768px) 30vw, 56vw"
            className="object-cover"
          />
        }
        center={
          <Image
            src={macroWide}
            alt=""
            fill
            placeholder="blur"
            sizes="100vw"
            className="object-cover"
          />
        }
        right={
          <Image
            src={macroMonstera}
            alt=""
            fill
            placeholder="blur"
            sizes="(min-width: 768px) 30vw, 56vw"
            className="object-cover"
          />
        }
      />

      {/* ----------------------------------------------------- Plant finder */}
      <section className="container-page section-y-lg">
        <div className="grid items-stretch gap-5 lg:grid-cols-2 lg:gap-6">
          <ClipReveal className="rounded-[1.5rem]">
            <Parallax className="aspect-[4/3] h-full min-h-[18rem] w-full lg:aspect-auto lg:min-h-[32rem]">
              <Image
                src={interior}
                alt=""
                aria-hidden="true"
                fill
                placeholder="blur"
                sizes="(min-width: 1024px) 46vw, 92vw"
                className="object-cover"
              />
            </Parallax>
          </ClipReveal>

          <RevealSection className="h-full">
            <div className="flex h-full flex-col justify-between gap-12 rounded-[1.5rem] border border-border-subtle bg-surface p-7 sm:p-10 lg:p-14">
              <RuledEyebrow>{tn("quiz")}</RuledEyebrow>
              <div>
                <DisplayHeading
                  lead={t("finderHeading")}
                  accent={t("finderHeadingAccent")}
                  size="md"
                />
                <p className="mt-5 max-w-md text-[16px] leading-relaxed text-text-secondary md:text-[17px]">
                  {t("finderBody", { count: quizQuestions.length })}
                </p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link
                    href="/quiz"
                    className="sheen group inline-flex items-center gap-3 rounded-full bg-[var(--shop-green)] py-2 pl-7 pr-2 text-[15px] font-semibold text-ink-50 transition-colors duration-300 hover:bg-[var(--shop-green-deep)]"
                  >
                    {t("finderCta")}
                    <span className="flex size-10 items-center justify-center rounded-full bg-ink-50 text-[var(--shop-green-deep)] transition-transform duration-500 ease-refined group-hover:translate-x-0.5">
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </span>
                  </Link>
                  <a
                    href={whatsappUrl(settings.whatsappNumber, tw("greeting"))}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-ink-950/25 px-7 py-[15px] text-[15px] font-semibold transition-colors duration-300 hover:border-ink-950 hover:bg-ink-950 hover:text-ink-50"
                  >
                    <WhatsAppIcon className="size-4" />
                    {t("finderWhatsapp")}
                  </a>
                </div>
              </div>
            </div>
          </RevealSection>
        </div>
      </section>
    </>
  );
}
