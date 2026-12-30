import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  getInfoValues,
  InfoCards,
  infoMetadata,
  InfoSection,
  WhatsAppButton,
} from "@/components/features/info-blocks";
import { PageIntro } from "@/components/features/page-intro";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import pick from "@/public/images/home-pick.webp";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return infoMetadata(locale, "contact");
}

export default async function ContactPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { settings, values } = await getInfoValues();

  const t = await getTranslations("info.contact");
  const ti = await getTranslations("info");
  const tf = await getTranslations("footer");
  const tn = await getTranslations("nav");
  const tw = await getTranslations("whatsapp");

  return (
    <div className="pb-[var(--spacing-section)]">
      <PageIntro
        crumbs={[{ label: tn("contact") }]}
        eyebrow={tf("helpHeading")}
        title={t("title")}
        lead={t("lead")}
        image={pick}
      />

      <div className="container-narrow pt-10 md:pt-16">
        {/* WhatsApp is the only channel, so it is the first thing on the page
            rather than one option in a list. The number is written out for
            anyone who would rather save it than tap. */}
        <section className="rounded-[1.5rem] border border-border-subtle bg-surface p-6 md:p-8">
          <h2 className="text-[clamp(1.5rem,1.2rem+1vw,2rem)]">{t("cardHeading")}</h2>
          <p className="mt-3 leading-relaxed text-text-secondary">{t("cardBody")}</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
            <WhatsAppButton number={settings.whatsappNumber} message={tw("greeting")}>
              {ti("chat")}
            </WhatsAppButton>
            <p className="text-[13.5px] text-text-secondary">
              {t("numberLabel")}{" "}
              <span className="numeric font-semibold text-[var(--shop-green)]">
                +{settings.whatsappNumber.replace(/[^0-9]/g, "")}
              </span>
            </p>
          </div>
        </section>

        <InfoSection heading={t("topicsHeading")} className="mt-12 md:mt-16">
          <InfoCards
            items={([1, 2, 3] as const).map((n) => ({
              title: t(`topic${n}Title`),
              body: t(`topic${n}Body`, values),
            }))}
          />
        </InfoSection>

        <div className="mt-10 flex flex-wrap gap-3">
          <Button asChild variant="outline" size="lg" className="px-7">
            <Link href="/faq">{t("faqLink")}</Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="px-7">
            <Link href="/guarantee">{ti("readGuarantee")}</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
