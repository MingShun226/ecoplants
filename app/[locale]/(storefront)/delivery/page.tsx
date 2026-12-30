import { Clock, Truck } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LeafRule } from "@/components/brand/primitives";
import {
  getInfoValues,
  InfoCards,
  InfoList,
  infoMetadata,
  InfoSection,
  WhatsAppButton,
} from "@/components/features/info-blocks";
import { PageIntro } from "@/components/features/page-intro";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import packing from "@/public/images/hero-packing.webp";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return infoMetadata(locale, "delivery");
}

export default async function DeliveryPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { settings, values } = await getInfoValues();

  const t = await getTranslations("info.delivery");
  const ti = await getTranslations("info");
  const tf = await getTranslations("footer");
  const ts = await getTranslations("shipping");
  const tw = await getTranslations("whatsapp");

  // The same two sentences the checkout and the product pages use, so the
  // promise reads identically wherever a shopper meets it.
  const times = [
    { Icon: Truck, text: ts("peninsular") },
    { Icon: Clock, text: ts("sameDay") },
  ];

  return (
    <div className="pb-[var(--spacing-section)]">
      <PageIntro
        crumbs={[{ label: tf("delivery") }]}
        eyebrow={tf("helpHeading")}
        title={t("title")}
        lead={t("lead")}
        image={packing}
      />

      <div className="container-narrow pt-10 md:pt-16">
        <InfoSection heading={t("timesHeading")}>
          <ul className="grid gap-3 sm:grid-cols-2">
            {times.map(({ Icon, text }) => (
              <li
                key={text}
                className="flex gap-4 rounded-[1.5rem] border border-border-subtle bg-surface p-6"
              >
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[var(--shop-sage)] text-[var(--shop-green-deep)]">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <p className="leading-relaxed text-text-secondary">{text}</p>
              </li>
            ))}
          </ul>
        </InfoSection>

        <InfoSection heading={t("costHeading")} className="mt-12 md:mt-16">
          <p className="text-lg leading-relaxed text-text-secondary">{t("costBody", values)}</p>
        </InfoSection>

        <InfoSection heading={t("eastHeading")} className="mt-12 md:mt-16">
          <p className="rounded-[1.5rem] bg-surface-sunken p-6 leading-relaxed text-text-secondary md:p-8">
            {t("eastBody")}
          </p>
        </InfoSection>

        <LeafRule className="my-12 md:my-16" />

        <InfoSection heading={t("howHeading")}>
          <InfoCards
            numbered
            items={([1, 2, 3] as const).map((n) => ({
              title: t(`how${n}Title`),
              body: t(`how${n}Body`),
            }))}
          />
        </InfoSection>

        <InfoSection heading={t("arrivalHeading")} className="mt-12 md:mt-16">
          <InfoList
            items={(["arrival1", "arrival2", "arrival3"] as const).map((key) => t(key, values))}
          />
        </InfoSection>

        <div className="mt-12 flex flex-wrap gap-3">
          <WhatsAppButton number={settings.whatsappNumber} message={tw("greeting")}>
            {ti("chat")}
          </WhatsAppButton>
          <Button asChild variant="outline" size="lg" className="px-7">
            <Link href="/guarantee">{ti("readGuarantee")}</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
