import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { PlantQuiz } from "@/components/features/plant-quiz";
import { browserCatalogue } from "@/lib/cart/catalogue";
import { getProducts } from "@/lib/data/queries";
import { pageAlternates } from "@/lib/seo/alternates";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "nav" });
  const th = await getTranslations({ locale, namespace: "home" });
  return {
    title: t("quiz"),
    description: th("quizLead"),
    alternates: pageAlternates(locale, "/quiz"),
  };
}

export default async function QuizPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  // The finder scores and draws every plant in the browser, so it is handed the
  // catalogue — without the long copy only a product page shows.
  const products = browserCatalogue(await getProducts());

  return (
    // PlantQuiz reads the hero's answer off the query string, and
    // useSearchParams suspends during prerender. Without this boundary the
    // page cannot be built statically and falls back to rendering on every
    // request — for a query param that is optional and usually absent.
    //
    // The finder lays itself out: a stage as tall as the window under the
    // header, so the fallback holds that same space in the same green.
    <Suspense
      fallback={
        <div className="min-h-[calc(100svh-4rem)] bg-[var(--shop-forest)] md:min-h-[calc(100svh-7rem)]" />
      }
    >
      <PlantQuiz products={products} />
    </Suspense>
  );
}
