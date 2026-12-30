import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  getInfoValues,
  infoMetadata,
  InfoProse,
  WhatsAppButton,
} from "@/components/features/info-blocks";
import { PageIntro } from "@/components/features/page-intro";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return infoMetadata(locale, "privacy");
}

/**
 * The privacy notice, describing what the code does and nothing more: the
 * checkout and sign-up fields, the three cookies (`ep_cart`, the sign-in
 * session, `ep_quiz`), where the data sits, and how to ask about it.
 *
 * If one of those changes — a new cookie, an analytics script, a payment
 * gateway — this page and its date change with it.
 */
export default async function PrivacyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { settings } = await getInfoValues();

  const t = await getTranslations("info.privacy");
  const ti = await getTranslations("info");
  const tf = await getTranslations("footer");
  const tw = await getTranslations("whatsapp");

  return (
    <div className="pb-[var(--spacing-section)]">
      <PageIntro
        crumbs={[{ label: tf("privacy") }]}
        eyebrow={tf("legalHeading")}
        title={t("title")}
        lead={t("lead")}
      />

      <div className="container-narrow pt-10 md:pt-16">
        <InfoProse
          updated={ti("updated")}
          sections={([1, 2, 3, 4, 5, 6] as const).map((n) => ({
            title: t(`s${n}Title`),
            body: t(`s${n}Body`),
          }))}
        />

        <div className="mt-10">
          <WhatsAppButton number={settings.whatsappNumber} message={tw("greeting")}>
            {ti("chat")}
          </WhatsAppButton>
        </div>
      </div>
    </div>
  );
}
