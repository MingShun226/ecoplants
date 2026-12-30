import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LeafRule } from "@/components/brand/primitives";
import { PageIntro } from "@/components/features/page-intro";
import { RevealSection } from "@/components/features/reveal-section";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getSettings, whatsappUrl } from "@/lib/data/settings";
import delivery from "@/public/images/home-delivery.webp";
import { pageAlternates } from "@/lib/seo/alternates";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "guarantee" });
  const { guaranteeDays: days } = await getSettings();
  return {
    title: t("headline", { days }),
    description: t("summary"),
    alternates: pageAlternates(locale, "/guarantee"),
  };
}

export default async function GuaranteePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const settings = await getSettings();
  const days = settings.guaranteeDays;

  const t = await getTranslations("guarantee");
  const ta = await getTranslations("actions");
  const th = await getTranslations("home");
  const tn = await getTranslations("nav");
  const tw = await getTranslations("whatsapp");
  const tp = await getTranslations("product");

  const steps = [1, 2, 3] as const;

  return (
    <div className="pb-[var(--spacing-section)]">
      <PageIntro
        crumbs={[{ label: tn("guarantee") }]}
        eyebrow={th("guaranteeEyebrow")}
        title={t("headline", { days })}
        lead={t("summary")}
        image={delivery}
      />

      <div className="container-narrow pt-10 md:pt-16">
        <RevealSection>
          <p className="text-lg leading-relaxed text-text-secondary">{t("context")}</p>
        </RevealSection>

        <LeafRule className="my-10 md:my-14" />

        <RevealSection>
          <ol className="grid gap-px overflow-hidden rounded-xl border border-border-subtle bg-border-subtle">
            {steps.map((n) => (
              <li key={n} className="flex gap-6 bg-surface p-8">
                <span className="numeric font-display text-4xl leading-none text-clay-600">
                  {n}
                </span>
                <div>
                  <h2 className="font-display text-xl">{t(`step${n}Title`, { days })}</h2>
                  <p className="mt-2.5 leading-relaxed text-text-secondary">
                    {t(`step${n}Body`, { days })}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </RevealSection>

        <RevealSection delay={0.08} className="mt-8 rounded-xl border border-border-subtle bg-surface-sunken p-8">
          <h2 className="font-display text-lg">{t("termsHeading")}</h2>
          <ul className="mt-5 space-y-3 text-sm leading-relaxed text-text-secondary">
            {(["term1", "term2", "term3", "term4", "term5"] as const).map((key) => (
              <li key={key} className="flex gap-3">
                <span aria-hidden="true" className="mt-2 size-1 shrink-0 rounded-full bg-clay-500" />
                {t(key, { days })}
              </li>
            ))}
          </ul>
        </RevealSection>

        <RevealSection delay={0.12} className="mt-8 rounded-xl border border-leaf-200 bg-leaf-50 p-8">
          <h2 className="font-display text-lg">{tp("variationHeading")}</h2>
          <p className="mt-3 text-sm leading-relaxed text-text-secondary">
            {th("storyBody")}
          </p>
        </RevealSection>

        <div className="mt-12 flex flex-wrap gap-3">
          <Button asChild size="lg" className="px-7">
            <a href={whatsappUrl(settings.whatsappNumber, tw("claim"))} target="_blank" rel="noopener noreferrer">
              {t("claimCta")}
            </a>
          </Button>
          <Button asChild variant="outline" size="lg" className="px-7">
            <Link href="/plants">{t("backToPlants")}</Link>
          </Button>
        </div>

        <p className="sr-only">{ta("readTerms")}</p>
      </div>
    </div>
  );
}
