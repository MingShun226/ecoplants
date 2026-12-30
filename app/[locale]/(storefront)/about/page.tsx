import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  getInfoValues,
  InfoCards,
  infoMetadata,
  WhatsAppButton,
} from "@/components/features/info-blocks";
import { PageIntro } from "@/components/features/page-intro";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import nursery from "@/public/images/hero-nursery.webp";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return infoMetadata(locale, "about");
}

export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { settings, values } = await getInfoValues();

  const t = await getTranslations("info.about");
  const ti = await getTranslations("info");
  const ta = await getTranslations("actions");
  const tn = await getTranslations("nav");
  const tw = await getTranslations("whatsapp");

  return (
    <div className="pb-[var(--spacing-section)]">
      <PageIntro
        crumbs={[{ label: tn("about") }]}
        eyebrow={t("eyebrow")}
        title={t("title")}
        lead={t("lead")}
        image={nursery}
      />

      <div className="container-narrow pt-10 md:pt-16">
        {/* Only what the shop already says about itself elsewhere on the site:
            how an order travels, what is chosen, what a page tells you, and
            the promise. No history, people or addresses — none are published. */}
        <InfoCards
          items={([1, 2, 3, 4, 5] as const).map((n) => ({
            title: t(`s${n}Title`),
            body: t(`s${n}Body`, values),
          }))}
        />

        <div className="mt-12 flex flex-wrap gap-3">
          <Button asChild size="lg" className="px-7">
            <Link href="/plants">{ta("shopPlants")}</Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="px-7">
            <Link href="/guarantee">{ti("readGuarantee")}</Link>
          </Button>
          <WhatsAppButton
            number={settings.whatsappNumber}
            message={tw("greeting")}
            className="bg-[var(--shop-sage)] text-[var(--shop-green-deep)] hover:bg-surface-sunken"
          >
            {ti("chat")}
          </WhatsAppButton>
        </div>
      </div>
    </div>
  );
}
