"use client";

import { ArrowLeft, ArrowRight, Check, PawPrint, RotateCcw, TriangleAlert } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { DisplayHeading } from "@/components/brand/display-heading";
import { PlantImage } from "@/components/brand/plant-image";
import { RuledEyebrow } from "@/components/brand/primitives";
import { CareLine, PetSafetyBadge } from "@/components/features/care";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { avoidList, quizQuestions, scoreQuiz, type QuizAnswers } from "@/lib/data/quiz";
import { recordQuizResponse } from "@/lib/data/quiz-actions";
import { toMajor } from "@/lib/utils/format";
import { cn } from "@/lib/utils";
import macroBougainvillea from "@/public/images/macro-bougainvillea.webp";
import macroMonstera from "@/public/images/macro-monstera.webp";
import macroThuja from "@/public/images/macro-thuja.webp";
import { fromPriceSen, type Product } from "@/types/catalog";

/** The panel's photograph changes every other question — three leaves, six steps. */
const PANEL_IMAGES = [macroMonstera, macroThuja, macroBougainvillea];

const LETTERS = ["A", "B", "C", "D", "E", "F"];

export function PlantQuiz({ products }: { products: Product[] }) {
  const t = useTranslations("quiz");
  const tn = useTranslations("nav");
  const th = useTranslations("home");
  const ta = useTranslations("actions");
  const searchParams = useSearchParams();

  /**
   * The hero asks question one, so arriving with it answered is normal. Read
   * off the URL rather than through a prop, because the quiz page is
   * prerendered — a page that reads `searchParams` on the server is rendered
   * on demand for every visit, and this one has nothing else that needs it.
   *
   * The value is validated against the question's own options: a hand-typed
   * `?light=banana` should start the quiz at the beginning, not seed an answer
   * that scoring will never match.
   */
  const seeded = useMemo(() => {
    const question = quizQuestions[0];
    const value = searchParams.get(question.id);
    return value && question.options.some((o) => o.value === value)
      ? ({ [question.id]: value } as QuizAnswers)
      : null;
  }, [searchParams]);

  // Read once, at mount. Later URL changes are this component's own doing.
  const [step, setStep] = useState(seeded ? 1 : 0);
  const [answers, setAnswers] = useState<QuizAnswers>(seeded ?? {});

  const total = quizQuestions.length;
  const done = step >= total;
  const question = quizQuestions[step];

  const choose = (value: string) => {
    setAnswers((prev) => ({ ...prev, [question.id]: value }));
    // A short beat before advancing so the selection is visible.
    window.setTimeout(() => setStep((s) => s + 1), 220);
  };

  if (done) {
    return (
      <Results
        products={products}
        answers={answers}
        onRestart={() => {
          setAnswers({});
          setStep(0);
        }}
      />
    );
  }

  const imageIndex = Math.floor(step / 2) % PANEL_IMAGES.length;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-12 xl:gap-20">
      {/* ------------------------------------------------------------ panel */}
      {/* What this is and how far along you are, held still while the question
          beside it changes. On a phone it is a short band above the question;
          from `lg` it is a tall panel that stays put as the options scroll. */}
      <aside className="on-forest relative isolate flex flex-col justify-between gap-8 overflow-hidden rounded-[1.5rem] p-6 md:rounded-[1.75rem] md:p-9 lg:sticky lg:top-28 lg:min-h-[min(40rem,calc(100svh-9rem))] lg:self-start lg:p-11">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          {/* All three are mounted and cross-fade, so the next one is already
              decoded when its turn comes. */}
          {PANEL_IMAGES.map((src, i) => (
            <Image
              key={src.src}
              src={src}
              alt=""
              fill
              preload={i === 0}
              placeholder="blur"
              sizes="(min-width: 1024px) 44vw, 92vw"
              className={cn(
                "object-cover transition-opacity duration-[900ms] ease-refined",
                i === imageIndex ? "opacity-100" : "opacity-0",
              )}
            />
          ))}
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--shop-forest)] via-[var(--shop-forest)]/80 via-45% to-[var(--shop-forest)]/35" />
        </div>

        <div className="flex items-center justify-between gap-4">
          <RuledEyebrow className="text-[var(--shop-butter)]" ruleClassName="bg-[var(--shop-butter)]">
            {tn("quiz")}
          </RuledEyebrow>
          <p className="numeric rounded-full bg-ink-50/12 px-3 py-1 text-[12px] font-semibold tracking-[0.08em] text-ink-50 backdrop-blur-sm">
            {String(step + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
          </p>
        </div>

        <div>
          <DisplayHeading
            as="p"
            lead={th("finderHeading")}
            accent={th("finderHeadingAccent")}
            size="md"
            className="hidden font-display lg:block"
            accentClassName="whitespace-nowrap"
          />
          <p className="mt-5 hidden max-w-md text-[15px] leading-relaxed text-text-secondary lg:block">
            {th("quizLead")}
          </p>

          {/* One bar per question. Filled up to and including the one on
              screen — an empty track on question one reads as broken rather
              than as "not started". */}
          <div
            className="flex gap-1.5 lg:mt-9"
            role="progressbar"
            aria-valuenow={step + 1}
            aria-valuemin={1}
            aria-valuemax={total}
            aria-label={t("stepLabel", { step: step + 1, total })}
          >
            {quizQuestions.map((q, i) => (
              <span key={q.id} className="h-1 flex-1 overflow-hidden rounded-full bg-ink-50/18">
                <span
                  className={cn(
                    "block h-full origin-left rounded-full bg-[var(--shop-butter)] transition-transform duration-700 ease-refined",
                    i <= step ? "scale-x-100" : "scale-x-0",
                  )}
                />
              </span>
            ))}
          </div>
        </div>
      </aside>

      {/* --------------------------------------------------------- question */}
      {/* Keyed on the step, so each question mounts fresh and its entrance
          replays. The animations are CSS keyframes; nothing here is hidden
          waiting for script. */}
      <div key={step} className="step-in flex flex-col lg:py-8">
        <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-clay-700">
          {t("stepLabel", { step: step + 1, total })}
        </p>
        <h1 className="mt-4 text-[clamp(1.75rem,1.25rem+1.9vw,2.75rem)] leading-[1.08]">
          {t(question.questionKey)}
        </h1>
        {question.helpKey ? (
          <p className="mt-4 max-w-xl text-[15.5px] leading-relaxed text-text-secondary">
            {t(question.helpKey)}
          </p>
        ) : null}

        <div className="mt-8 flex flex-col gap-3">
          {question.options.map((option, i) => {
            const selected = answers[question.id] === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => choose(option.value)}
                aria-pressed={selected}
                style={{ animationDelay: `${0.08 + i * 0.06}s` }}
                className={cn(
                  "rise-in group flex w-full items-center gap-4 rounded-[1.25rem] border px-4 py-4 text-left transition-[border-color,background-color,box-shadow] duration-300 ease-refined sm:px-5",
                  selected
                    ? "border-[var(--shop-green)] bg-leaf-50 shadow-[0_0_0_4px_color-mix(in_oklch,var(--shop-green)_14%,transparent)]"
                    : "border-border-subtle bg-surface hover:border-[var(--shop-green)] hover:shadow-[0_10px_30px_-18px_oklch(0.3_0.06_152/0.55)]",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex size-10 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold transition-colors duration-300",
                    selected
                      ? "bg-[var(--shop-green)] text-ink-50"
                      : "bg-surface-sunken text-text-secondary group-hover:bg-[var(--shop-sage)] group-hover:text-[var(--shop-green-deep)]",
                  )}
                >
                  {selected ? <Check className="size-4" strokeWidth={3} /> : LETTERS[i]}
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block font-display text-[17px] leading-snug">
                    {t(option.labelKey)}
                  </span>
                  {option.hintKey ? (
                    <span className="mt-0.5 block text-[13.5px] leading-relaxed text-text-tertiary">
                      {t(option.hintKey)}
                    </span>
                  ) : null}
                </span>

                <ArrowRight
                  className="size-4 shrink-0 -translate-x-1 text-[var(--shop-green)] opacity-0 transition-all duration-300 ease-refined group-hover:translate-x-0 group-hover:opacity-100"
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>

        {step > 0 ? (
          <Button
            variant="ghost"
            className="group mt-6 w-fit"
            onClick={() => setStep((s) => s - 1)}
          >
            <ArrowLeft
              className="size-4 transition-transform duration-300 ease-refined group-hover:-translate-x-0.5"
              aria-hidden="true"
            />
            {ta("back")}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

/** Why it fits, then what to watch for — the same list on every card. */
function MatchNotes({ match }: { match: ReturnType<typeof scoreQuiz>[number] }) {
  const t = useTranslations("quiz");

  return (
    <ul className="space-y-2.5 text-[14.5px] leading-snug">
      {match.reasons.map((reason) => (
        <li key={reason} className="flex gap-3 text-text-secondary">
          <span
            aria-hidden="true"
            className="mt-px flex size-5 shrink-0 items-center justify-center rounded-full bg-[var(--shop-sage)] text-[var(--shop-green-deep)]"
          >
            <Check className="size-3" strokeWidth={3} />
          </span>
          {t(reason)}
        </li>
      ))}
      {match.cautions.map((caution) => (
        <li key={caution} className="flex gap-3 text-clay-800">
          <span
            aria-hidden="true"
            className="mt-px flex size-5 shrink-0 items-center justify-center rounded-full bg-clay-100 text-clay-700"
          >
            <TriangleAlert className="size-3" strokeWidth={2.5} />
          </span>
          {t(caution)}
        </li>
      ))}
    </ul>
  );
}

function Results({
  products,
  answers,
  onRestart,
}: {
  products: Product[];
  answers: QuizAnswers;
  onRestart: () => void;
}) {
  const t = useTranslations("quiz");
  const ta = useTranslations("actions");
  const tp = useTranslations("product");
  const format = useFormatter();
  const locale = useLocale() as Locale;

  const matches = scoreQuiz(products, answers).slice(0, 3);
  const avoid = avoidList(products, answers);

  // Recorded once the results are actually reached — not per question, which
  // would log half-finished attempts as though they were opinions.
  //
  // Fire-and-forget on purpose: the action swallows its own failures, and a
  // shopper looking at their plants must never wait on analytics.
  const recorded = useRef(false);
  useEffect(() => {
    if (recorded.current || matches.length === 0) return;
    recorded.current = true;
    void recordQuizResponse(
      answers as Record<string, string>,
      matches.map((m) => m.product.id),
      locale,
    );
  }, [answers, matches, locale]);

  if (matches.length === 0) {
    return (
      <div className="step-in mx-auto flex max-w-xl flex-col items-center rounded-[1.75rem] border border-border-subtle bg-surface px-7 py-14 text-center md:py-20">
        <span className="flex size-14 items-center justify-center rounded-full bg-[var(--shop-sage)] text-[var(--shop-green-deep)]">
          <RotateCcw className="size-6" aria-hidden="true" />
        </span>
        <DisplayHeading as="h1" lead={t("noneTitle")} size="sm" className="mt-7" />
        <p className="mt-4 text-[15.5px] leading-relaxed text-text-secondary">{t("noneBody")}</p>
        <Button size="lg" className="mt-9" onClick={onRestart}>
          {ta("startAgain")}
        </Button>
      </div>
    );
  }

  const [best, ...others] = matches;
  const money = (product: Product) => format.number(toMajor(fromPriceSen(product)), "currency");

  const bestTr = best.product.t[locale];

  return (
    <div className="step-in">
      {/* ----------------------------------------------------------- header */}
      <div className="flex flex-col items-start gap-5">
        <RuledEyebrow>{t("resultsEyebrow")}</RuledEyebrow>
        <DisplayHeading
          as="h1"
          lead={
            matches.length === 1
              ? t("resultsHeadingOne")
              : t("resultsHeading", { count: matches.length })
          }
          accent={matches.length === 1 ? undefined : t("resultsHeadingAccent")}
          size="lg"
        />
        <p className="max-w-2xl text-[16px] leading-relaxed text-text-secondary">
          {t("resultsLead")}
        </p>
      </div>

      {/* ------------------------------------------------------- best match */}
      {/* The answer to the question the visitor came with, given the room of a
          product page rather than a third of a row. */}
      <article className="mt-10 grid overflow-hidden rounded-[1.75rem] border border-border-subtle bg-surface md:mt-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <Link
          href={`/plants/${bestTr.slug}`}
          className="group relative block aspect-[4/3] overflow-hidden bg-surface-sunken lg:aspect-auto lg:min-h-[32rem]"
        >
          <PlantImage
            product={best.product}
            priority
            sizes="(max-width: 1024px) 100vw, 42vw"
            className="transition-transform duration-[1100ms] ease-refined group-hover:scale-[1.04]"
          />
          <span className="absolute left-4 top-4 rounded-full bg-[var(--shop-green)] px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-50">
            {t("bestMatch")}
          </span>
        </Link>

        <div className="flex flex-col p-7 md:p-10 xl:p-14">
          <CareLine attributes={best.product.attributes} />

          <h2 className="mt-3 text-[clamp(1.875rem,1.4rem+1.6vw,2.75rem)] leading-[1.05]">
            <Link href={`/plants/${bestTr.slug}`} className="link-draw">
              {bestTr.name}
            </Link>
          </h2>
          {/* Several plants here are sold under their botanical name, and
              printing it twice is noise. */}
          {best.product.nameBotanical.toLowerCase() !== bestTr.name.toLowerCase() ? (
            <p className="mt-1.5 text-[14.5px] italic text-text-tertiary">
              {best.product.nameBotanical}
            </p>
          ) : null}

          <p className="numeric mt-5 font-display text-2xl">
            <span className="mr-1.5 font-sans text-[13px] font-normal tracking-normal text-text-tertiary">
              {tp("from")}
            </span>
            {money(best.product)}
          </p>

          <div className="mt-7 border-t border-border-subtle pt-7">
            <MatchNotes match={best} />
          </div>

          <div className="mt-auto pt-9">
            <Button asChild size="lg" className="group w-full sm:w-auto">
              <Link href={`/plants/${bestTr.slug}`}>
                {ta("viewDetails")}
                <ArrowRight
                  className="size-4 transition-transform duration-300 ease-refined group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </Button>
          </div>
        </div>
      </article>

      {/* ---------------------------------------------------------- the rest */}
      {others.length > 0 ? (
        <section className="mt-12 md:mt-16">
          <h2 className="text-[clamp(1.375rem,1.15rem+0.8vw,1.75rem)]">{t("alsoFits")}</h2>

          <div className="mt-6 grid gap-5 md:grid-cols-2 md:gap-6">
            {others.map((match) => {
              const tr = match.product.t[locale];
              return (
                <article
                  key={match.product.id}
                  className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] overflow-hidden rounded-[1.5rem] border border-border-subtle bg-surface"
                >
                  <Link
                    href={`/plants/${tr.slug}`}
                    className="group relative block min-h-[15rem] overflow-hidden bg-surface-sunken"
                  >
                    <PlantImage
                      product={match.product}
                      sizes="(max-width: 768px) 40vw, 20vw"
                      className="transition-transform duration-[1100ms] ease-refined group-hover:scale-[1.05]"
                    />
                  </Link>

                  <div className="flex flex-col p-5 sm:p-6">
                    <CareLine attributes={match.product.attributes} />
                    <h3 className="mt-2 text-xl leading-tight">
                      <Link href={`/plants/${tr.slug}`} className="link-draw">
                        {tr.name}
                      </Link>
                    </h3>
                    <p className="numeric mt-1 text-[15px] font-semibold">
                      <span className="mr-1 text-[12.5px] font-normal text-text-tertiary">
                        {tp("from")}
                      </span>
                      {money(match.product)}
                    </p>

                    <div className="mt-4">
                      <MatchNotes match={match} />
                    </div>

                    {/* Cards stretch to the taller of the pair, so the action is
                        pinned to the bottom instead of floating wherever the
                        list happens to end. */}
                    <div className="mt-auto pt-5">
                      <Button asChild variant="outline" className="w-full">
                        <Link href={`/plants/${tr.slug}`}>{ta("viewDetails")}</Link>
                      </Button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* ------------------------------------------------------------- avoid */}
      {avoid.length > 0 ? (
        <div className="mt-12 rounded-[1.5rem] border border-clay-200 bg-clay-50 p-6 md:mt-16 md:p-9">
          <h2 className="flex items-center gap-3 text-xl">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-clay-100 text-clay-700">
              <PawPrint className="size-5" aria-hidden="true" />
            </span>
            {t("avoidHeading")}
          </h2>
          <p className="mt-4 max-w-2xl text-[14.5px] leading-relaxed text-text-secondary">
            {t("avoidBody")}
          </p>
          <ul className="mt-5 flex flex-wrap gap-2">
            {avoid.map((product) => (
              <li key={product.id}>
                <Link
                  href={`/plants/${product.t[locale].slug}`}
                  className="inline-flex items-center gap-2.5 rounded-full border border-border-default bg-surface px-4 py-2 text-sm text-text-secondary transition-colors hover:border-clay-400 hover:text-text-primary"
                >
                  {product.t[locale].name}
                  <PetSafetyBadge petSafe={false} />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="mt-12 flex flex-wrap gap-3">
        <Button variant="outline" size="lg" className="group" onClick={onRestart}>
          <RotateCcw
            className="size-4 transition-transform duration-500 ease-refined group-hover:-rotate-90"
            aria-hidden="true"
          />
          {t("retake")}
        </Button>
        <Button asChild variant="ghost" size="lg">
          <Link href="/plants">{t("browseInstead")}</Link>
        </Button>
      </div>
    </div>
  );
}
