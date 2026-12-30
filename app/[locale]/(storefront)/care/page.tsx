import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LeafRule } from "@/components/brand/primitives";
import {
  getInfoValues,
  InfoCards,
  InfoList,
  infoMetadata,
  InfoPanel,
  InfoSection,
  WhatsAppButton,
} from "@/components/features/info-blocks";
import { PageIntro } from "@/components/features/page-intro";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import interior from "@/public/images/home-interior.webp";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return infoMetadata(locale, "care");
}

/**
 * One care page, three sections.
 *
 * The footer links to the page and to two of its sections by hash
 * (`/care#watering`, `/care#pet-safety`), so those ids are part of the site's
 * links — rename one and a footer link stops landing where it says it does.
 */
export default async function CarePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { settings, values } = await getInfoValues();

  const t = await getTranslations("info.care");
  const ti = await getTranslations("info");
  const tf = await getTranslations("footer");
  const tn = await getTranslations("nav");
  const tw = await getTranslations("whatsapp");

  const jumps = [
    { href: "#basics", label: t("basicsHeading") },
    { href: "#watering", label: t("wateringHeading") },
    { href: "#pet-safety", label: t("petHeading") },
  ];

  return (
    <div className="pb-[var(--spacing-section)]">
      <PageIntro
        crumbs={[{ label: tf("careGuides") }]}
        eyebrow={tf("learnHeading")}
        title={t("title")}
        lead={t("lead")}
        image={interior}
      />

      <div className="container-narrow pt-10 md:pt-16">
        <nav aria-label={tf("careGuides")}>
          <ul className="flex flex-wrap gap-2">
            {jumps.map((jump) => (
              <li key={jump.href}>
                <a
                  href={jump.href}
                  className="inline-flex rounded-full bg-[var(--shop-sage)] px-4 py-2 text-[13.5px] font-semibold text-[var(--shop-green-deep)] transition-colors hover:bg-surface-sunken"
                >
                  {jump.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <InfoSection id="basics" heading={t("basicsHeading")} className="mt-10 md:mt-14">
          <InfoCards
            items={([1, 2, 3, 4] as const).map((n) => ({
              title: t(`basics${n}Title`),
              body: t(`basics${n}Body`, values),
            }))}
          />
        </InfoSection>

        <LeafRule className="my-12 md:my-16" />

        <InfoSection id="watering" heading={t("wateringHeading")} lead={t("wateringLead")}>
          <InfoList
            className="rounded-[1.5rem] border border-border-subtle bg-surface p-6 md:p-8"
            items={([1, 2, 3, 4, 5] as const).map((n) => t(`watering${n}`))}
          />
        </InfoSection>

        <LeafRule className="my-12 md:my-16" />

        <InfoSection id="pet-safety" heading={t("petHeading")} lead={t("petLead")}>
          <InfoCards
            items={([1, 2, 3, 4] as const).map((n) => ({
              title: t(`pet${n}Title`),
              body: t(`pet${n}Body`),
            }))}
          />
        </InfoSection>

        <InfoPanel heading={t("askHeading")} body={t("askBody")} className="mt-12 md:mt-16">
          <div className="mt-6 flex flex-wrap gap-3">
            <WhatsAppButton number={settings.whatsappNumber} message={tw("greeting")}>
              {ti("chat")}
            </WhatsAppButton>
            <Button asChild variant="outline" size="lg" className="px-7">
              <Link href="/quiz">{tn("quiz")}</Link>
            </Button>
          </div>
        </InfoPanel>
      </div>
    </div>
  );
}
