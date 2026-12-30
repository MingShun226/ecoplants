import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  getInfoValues,
  infoMetadata,
  InfoProse,
  WhatsAppButton,
} from "@/components/features/info-blocks";
import { PageIntro } from "@/components/features/page-intro";
import { Link } from "@/i18n/navigation";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return infoMetadata(locale, "terms");
}

/**
 * The terms, limited to what the shop does today: ordering, prices, delivery,
 * the guarantee, accounts and which law applies. A clause belongs here once
 * the thing it describes exists — payment terms, for one, wait for a gateway.
 */
export default async function TermsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { settings, values } = await getInfoValues();

  const t = await getTranslations("info.terms");
  const ti = await getTranslations("info");
  const tf = await getTranslations("footer");
  const tw = await getTranslations("whatsapp");

  // The two sections that summarise another page point at it.
  const links: Partial<Record<number, React.ReactNode>> = {
    3: <Link href="/delivery">{tf("delivery")}</Link>,
    4: <Link href="/guarantee">{ti("readGuarantee")}</Link>,
  };

  return (
    <div className="pb-[var(--spacing-section)]">
      <PageIntro
        crumbs={[{ label: tf("terms") }]}
        eyebrow={tf("legalHeading")}
        title={t("title")}
        lead={t("lead")}
      />

      <div className="container-narrow pt-10 md:pt-16">
        <InfoProse
          updated={ti("updated")}
          sections={([1, 2, 3, 4, 5, 6, 7] as const).map((n) => ({
            title: t(`s${n}Title`),
            body: t(`s${n}Body`, values),
            link: links[n],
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
