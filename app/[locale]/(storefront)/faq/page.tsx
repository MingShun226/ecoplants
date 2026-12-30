import { Plus } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  getInfoValues,
  infoMetadata,
  InfoPanel,
  WhatsAppButton,
} from "@/components/features/info-blocks";
import { PageIntro } from "@/components/features/page-intro";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return infoMetadata(locale, "faq");
}

const QUESTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

export default async function FaqPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { settings, values } = await getInfoValues();

  const t = await getTranslations("info.faq");
  const ti = await getTranslations("info");
  const tf = await getTranslations("footer");
  const tw = await getTranslations("whatsapp");

  return (
    <div className="pb-[var(--spacing-section)]">
      <PageIntro
        crumbs={[{ label: tf("faq") }]}
        eyebrow={tf("helpHeading")}
        title={t("title")}
        lead={t("lead")}
      />

      <div className="container-narrow pt-10 md:pt-16">
        {/* Native disclosure: it opens without script, the answers are in the
            page for a search engine and for find-in-page, and the keyboard
            behaviour is the browser's own. */}
        <div className="overflow-hidden rounded-[1.5rem] border border-border-subtle bg-surface">
          {QUESTIONS.map((n) => (
            <details key={n} className="group border-t border-border-subtle first:border-t-0">
              <summary className="flex cursor-pointer list-none items-start justify-between gap-6 p-6 md:px-8 [&::-webkit-details-marker]:hidden">
                <h2 className="font-display text-lg">{t(`q${n}`)}</h2>
                <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-[var(--shop-sage)] text-[var(--shop-green-deep)]">
                  <Plus
                    className="size-4 transition-transform duration-300 group-open:rotate-45"
                    aria-hidden="true"
                  />
                </span>
              </summary>
              <p className="px-6 pb-6 leading-relaxed text-text-secondary md:px-8 md:pb-8">
                {t(`a${n}`, values)}
              </p>
            </details>
          ))}
        </div>

        <InfoPanel heading={t("moreHeading")} body={t("moreBody")} className="mt-10">
          <div className="mt-6 flex flex-wrap gap-3">
            <WhatsAppButton number={settings.whatsappNumber} message={tw("greeting")}>
              {ti("chat")}
            </WhatsAppButton>
            <Button asChild variant="outline" size="lg" className="px-7">
              <Link href="/delivery">{tf("delivery")}</Link>
            </Button>
          </div>
        </InfoPanel>
      </div>
    </div>
  );
}
