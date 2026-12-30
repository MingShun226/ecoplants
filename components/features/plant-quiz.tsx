"use client";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  Droplet,
  Minus,
  PawPrint,
  RotateCcw,
  Ruler,
  Snowflake,
  Sprout,
  Sun,
  TriangleAlert,
} from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PlantImage } from "@/components/brand/plant-image";
import { RuledEyebrow } from "@/components/brand/primitives";
import { LightIcon, PetSafetyBadge } from "@/components/features/care";
import { QuizScene } from "@/components/features/quiz-scenes";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { lightKeys, waterKeys } from "@/lib/data/facets";
import {
  avoidList,
  type FitAspect,
  type QuizAnswers,
  type QuizMatch,
  quizQuestions,
  scoreQuiz,
} from "@/lib/data/quiz";
import { recordQuizResponse } from "@/lib/data/quiz-actions";
import { cn } from "@/lib/utils";
import { toMajor } from "@/lib/utils/format";
import macroMonstera from "@/public/images/macro-monstera.webp";
import macroThuja from "@/public/images/macro-thuja.webp";
import macroWide from "@/public/images/macro-wide.webp";
import { fromPriceSen, type Product } from "@/types/catalog";
import "./quiz.css";

/** The leaf behind the stage changes every other question — three leaves, six steps. */
const STAGE_IMAGES = [macroMonstera, macroThuja, macroWide];

/**
 * The plant finder.
 *
 * One stage, as tall as the window under the header, so the page is the
 * question and nothing else — no footer showing beneath it. A question is a
 * line of words and a row of pictures: each answer is a tile with a drawing of
 * what it means (see quiz-scenes.tsx), so it can be chosen by looking.
 *
 * The results open on the same stage: the best match at full height, its
 * photograph whole, and how it fits shown as a row of marks, one for each
 * thing that was asked. The answers are drawn again underneath; pressing one
 * goes back to that question alone and returns with the new result.
 */
export function PlantQuiz({ products }: { products: Product[] }) {
  const t = useTranslations("quiz");
  const tn = useTranslations("nav");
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
  /** Back from the results to change one answer: the next choice returns there. */
  const [revising, setRevising] = useState(false);
  const advancing = useRef(false);

  const total = quizQuestions.length;
  const done = step >= total;
  const question = quizQuestions[Math.min(step, total - 1)];

  const choose = useCallback(
    (value: string) => {
      if (advancing.current) return;
      advancing.current = true;
      setAnswers((prev) => ({ ...prev, [question.id]: value }));
      // A short beat before advancing so the selection is visible.
      window.setTimeout(() => {
        advancing.current = false;
        setStep((s) => (revising ? total : s + 1));
        setRevising(false);
      }, 240);
    },
    [question.id, revising, total],
  );

  // The number keys pick an answer: 1 for the first tile, and so on.
  useEffect(() => {
    if (done) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const option = question.options[Number(e.key) - 1];
      if (option) choose(option.value);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [choose, done, question]);

  if (done) {
    return (
      <Results
        products={products}
        answers={answers}
        onRestart={() => {
          setAnswers({});
          setRevising(false);
          setStep(0);
        }}
        onRevise={(index) => {
          setRevising(true);
          setStep(index);
        }}
      />
    );
  }

  return (
    <Stage image={Math.floor(step / 2) % STAGE_IMAGES.length}>
      {/* ------------------------------------------------------------- where */}
      <div className="flex items-center gap-4 md:gap-8">
        <RuledEyebrow
          className="shrink-0 text-[var(--shop-butter)]"
          ruleClassName="hidden bg-[var(--shop-butter)] sm:block"
        >
          {tn("quiz")}
        </RuledEyebrow>

        {/* One bar per question, filled up to and including the one on screen
            — an empty track on question one reads as broken rather than as
            "not started". */}
        <div
          className="mx-auto flex w-full max-w-md gap-1.5"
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

        <p className="numeric shrink-0 text-[12.5px] font-semibold tracking-[0.14em] text-text-tertiary">
          <b className="font-semibold text-ink-50">{String(step + 1).padStart(2, "0")}</b> /{" "}
          {String(total).padStart(2, "0")}
        </p>
      </div>

      {/* ---------------------------------------------------------- question */}
      {/* Keyed on the step, so each question mounts fresh and its entrance
          replays. The animations are CSS keyframes; nothing here is hidden
          waiting for script. */}
      <div
        key={step}
        className="step-in flex flex-1 flex-col items-center justify-center py-7 text-center md:py-10"
      >
        <h1 className="max-w-3xl text-balance text-[clamp(1.75rem,1.05rem+2.7vw,3.5rem)] leading-[1.05]">
          {t(question.questionKey)}
        </h1>

        {/* A list of rows on a phone, a row of tiles from `lg`. */}
        <div
          className="mt-7 grid w-full max-w-xl grid-cols-1 gap-3 md:mt-11 lg:max-w-none lg:justify-center lg:gap-5 lg:[grid-template-columns:repeat(var(--n),minmax(0,17.5rem))]"
          style={{ "--n": question.options.length } as React.CSSProperties}
        >
          {question.options.map((option, i) => {
            const selected = answers[question.id] === option.value;
            return (
              <div key={option.value} className="rise-in" style={{ animationDelay: `${0.1 + i * 0.07}s` }}>
                <button
                  type="button"
                  onClick={() => choose(option.value)}
                  aria-pressed={selected}
                  className={cn(
                    "q-tile group relative flex size-full items-center gap-4 rounded-[1.25rem] bg-ink-50 p-2.5 pr-4 text-left text-ink-950 outline-none transition-[transform,box-shadow] duration-500 ease-refined",
                    "shadow-[0_1.5rem_2.5rem_-1.5rem_oklch(0.08_0.03_150/0.9)] hover:-translate-y-1.5 focus-visible:-translate-y-1.5",
                    "lg:flex-col lg:items-stretch lg:gap-0 lg:rounded-[1.6rem] lg:p-3 lg:pb-6 lg:text-center",
                    selected
                      ? "ring-[3px] ring-[var(--shop-butter)]"
                      : "ring-0 focus-visible:ring-[3px] focus-visible:ring-[var(--shop-butter)]",
                  )}
                >
                  <span className="relative block aspect-[4/3] w-[6.5rem] shrink-0 overflow-hidden rounded-[0.9rem] bg-[var(--color-leaf-100)] sm:w-32 lg:w-full lg:rounded-[1.15rem]">
                    <QuizScene id={question.id} value={option.value} />
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute right-1.5 top-1.5 size-6 items-center justify-center rounded-full text-[11px] font-semibold transition-colors duration-300 lg:right-2.5 lg:top-2.5 lg:size-7",
                        // The number is the key to press, so it is only
                        // printed where there is a keyboard to press it on.
                        selected
                          ? "flex bg-[var(--shop-green)] text-ink-50"
                          : "hidden bg-ink-50/85 text-[var(--shop-green-deep)] lg:flex",
                      )}
                    >
                      {selected ? <Check className="size-3.5" strokeWidth={3} /> : i + 1}
                    </span>
                  </span>

                  <span className="min-w-0 flex-1 lg:mt-4 lg:px-1">
                    <span className="block font-display text-[17px] leading-snug lg:text-[19px]">
                      {t(option.labelKey)}
                    </span>
                    {option.hintKey ? (
                      <span className="mt-0.5 block text-[13px] leading-snug text-ink-950/60 lg:mt-1 lg:text-[13.5px]">
                        {t(option.hintKey)}
                      </span>
                    ) : null}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* -------------------------------------------------------------- back */}
      <div className="flex min-h-11 items-center">
        {step > 0 || revising ? (
          <button
            type="button"
            onClick={() => {
              if (revising) {
                setRevising(false);
                setStep(total);
              } else {
                setStep((s) => s - 1);
              }
            }}
            className="group inline-flex items-center gap-2 rounded-full border border-ink-50/25 py-2.5 pl-3.5 pr-5 text-[13.5px] font-semibold transition-colors duration-300 hover:border-ink-50 hover:bg-ink-50 hover:text-[var(--shop-forest)]"
          >
            <ArrowLeft
              className="size-4 transition-transform duration-300 ease-refined group-hover:-translate-x-0.5"
              aria-hidden="true"
            />
            {ta("back")}
          </button>
        ) : null}
      </div>
    </Stage>
  );
}

/**
 * The stage: forest green, a leaf behind it, and as tall as the window under
 * the header — 4rem of it on a phone, 7rem with the announcement bar above.
 */
function Stage({ image, children }: { image: number; children: ReactNode }) {
  return (
    <section className="on-forest relative isolate overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        {/* All three are mounted and cross-fade, so the next one is already
            decoded when its turn comes. */}
        {STAGE_IMAGES.map((src, i) => (
          <Image
            key={src.src}
            src={src}
            alt=""
            fill
            preload={i === 0}
            quality={60}
            sizes="100vw"
            className={cn(
              "object-cover transition-opacity duration-[1100ms] ease-refined",
              i === image ? "opacity-100" : "opacity-0",
            )}
          />
        ))}
        <div className="absolute inset-0 bg-[linear-gradient(180deg,oklch(0.2_0.04_154/0.93),oklch(0.21_0.04_154/0.8)_45%,oklch(0.17_0.04_154/0.95))]" />
      </div>
      <div className="container-page flex min-h-[calc(100svh-4rem)] flex-col py-5 md:min-h-[calc(100svh-7rem)] md:py-8">
        {children}
      </div>
    </section>
  );
}

const FIT_ORDER: FitAspect[] = ["light", "water", "care", "size", "aircon", "pets"];
const FIT_ICON = {
  light: Sun,
  water: Droplet,
  care: Sprout,
  size: Ruler,
  aircon: Snowflake,
  pets: PawPrint,
} as const;
const FIT_LABEL = {
  light: "fitLight",
  water: "fitWater",
  care: "fitCare",
  size: "fitSize",
  aircon: "fitAircon",
  pets: "fitPets",
} as const;
const FIT_WORD = { good: "fitGood", ok: "fitOk", watch: "fitWatch" } as const;

/**
 * How a plant fits, one mark for each thing that was asked: a tick where it
 * suits, a dash where it is near enough, a warning where it will need
 * watching. The sentence behind each warning is printed by `Cautions`.
 */
function FitRow({ fit, dark }: { fit: QuizMatch["fit"]; dark?: boolean }) {
  const t = useTranslations("quiz");
  return (
    <ul className={cn("flex flex-wrap", dark ? "gap-x-5 gap-y-4 md:gap-x-7" : "gap-x-2.5 gap-y-3 sm:gap-x-4")}>
      {FIT_ORDER.map((aspect) => {
        const level = fit[aspect];
        if (!level) return null;
        const Icon = FIT_ICON[aspect];
        return (
          <li key={aspect} className="flex flex-col items-center gap-2 text-center">
            <span
              className={cn(
                "relative flex items-center justify-center rounded-full border",
                dark ? "size-14 md:size-16" : "size-9 sm:size-11",
                level === "watch"
                  ? dark
                    ? "border-clay-400/80 bg-clay-500/20 text-clay-200"
                    : "border-clay-300 bg-clay-50 text-clay-700"
                  : level === "good"
                    ? dark
                      ? "border-[var(--shop-butter)]/55 bg-ink-50/8 text-ink-50"
                      : "border-leaf-300 bg-leaf-50 text-[var(--shop-green-deep)]"
                    : dark
                      ? "border-ink-50/22 text-ink-50/65"
                      : "border-border-default text-text-tertiary",
              )}
            >
              <Icon
                className={dark ? "size-6 md:size-7" : "size-4 sm:size-5"}
                strokeWidth={1.6}
                aria-hidden="true"
              />
              <span
                aria-hidden="true"
                className={cn(
                  "absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full",
                  level === "watch"
                    ? "bg-clay-500 text-ink-50"
                    : level === "good"
                      ? "bg-[var(--shop-butter)] text-[var(--shop-forest)]"
                      : dark
                        ? "bg-ink-50/25 text-ink-50"
                        : "bg-border-default text-text-secondary",
                )}
              >
                {level === "watch" ? (
                  <TriangleAlert className="size-3" strokeWidth={2.5} />
                ) : level === "good" ? (
                  <Check className="size-3" strokeWidth={3.5} />
                ) : (
                  <Minus className="size-3" strokeWidth={3} />
                )}
              </span>
            </span>
            <span
              className={cn(
                "font-semibold uppercase",
                dark
                  ? "text-[11.5px] tracking-[0.12em] text-text-secondary"
                  : "text-[10px] tracking-[0.06em] text-text-tertiary sm:text-[11.5px] sm:tracking-[0.12em]",
              )}
            >
              {t(FIT_LABEL[aspect])}
              <span className="sr-only">: {t(FIT_WORD[level])}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** What to watch for, said plainly. The ticks need no sentence; these do. */
function Cautions({ match, dark }: { match: QuizMatch; dark?: boolean }) {
  const t = useTranslations("quiz");
  if (match.cautions.length === 0) return null;
  return (
    <ul className="space-y-2 text-[14px] leading-snug">
      {match.cautions.map((caution) => (
        <li key={caution} className={cn("flex gap-2.5", dark ? "text-clay-200" : "text-clay-800")}>
          <TriangleAlert className="mt-0.5 size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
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
  onRevise,
}: {
  products: Product[];
  answers: QuizAnswers;
  onRestart: () => void;
  onRevise: (index: number) => void;
}) {
  const t = useTranslations("quiz");
  const ta = useTranslations("actions");
  const tp = useTranslations("product");
  const tat = useTranslations("attributes");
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

  /** What was answered, drawn again; each one goes back to its question. */
  const recap = (
    <section className="container-page py-12 md:py-16">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="text-[clamp(1.375rem,1.15rem+0.8vw,1.75rem)]">{t("answersHeading")}</h2>
        <p className="text-[13.5px] text-text-tertiary">{t("answersHint")}</p>
      </div>
      <ul className="mt-6 grid grid-cols-3 gap-3 md:grid-cols-6 md:gap-4">
        {quizQuestions.map((question, index) => {
          const option = question.options.find((o) => o.value === answers[question.id]);
          if (!option) return null;
          return (
            <li key={question.id}>
              <button
                type="button"
                onClick={() => onRevise(index)}
                aria-label={`${t(question.questionKey)} ${t(option.labelKey)}`}
                className="q-tile group flex w-full flex-col gap-2.5 rounded-[1.1rem] border border-border-subtle bg-surface p-2 pb-3 text-center transition-[border-color,transform,box-shadow] duration-300 ease-refined hover:-translate-y-1 hover:border-[var(--shop-green)] hover:shadow-[0_14px_30px_-20px_oklch(0.3_0.06_152/0.6)]"
              >
                <span className="relative block aspect-[4/3] w-full overflow-hidden rounded-[0.8rem] bg-[var(--color-leaf-100)]">
                  <QuizScene id={question.id} value={option.value} />
                </span>
                <span className="px-1 text-[13px] font-semibold leading-tight">
                  {t(option.labelKey)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );

  if (matches.length === 0) {
    return (
      <>
        <Stage image={2}>
          <div className="step-in m-auto flex max-w-xl flex-col items-center py-10 text-center">
            <span className="flex size-16 items-center justify-center rounded-full bg-ink-50/10 text-[var(--shop-butter)]">
              <Sprout className="size-7" strokeWidth={1.6} aria-hidden="true" />
            </span>
            <h1 className="mt-7 text-balance text-[clamp(1.75rem,1.2rem+2.2vw,3rem)] leading-[1.06]">
              {t("noneTitle")}
            </h1>
            <p className="mt-4 text-[15.5px] leading-relaxed text-text-secondary">{t("noneBody")}</p>
            <button
              type="button"
              onClick={onRestart}
              className="mt-9 inline-flex items-center gap-2.5 rounded-full bg-ink-50 px-7 py-3.5 text-[15px] font-semibold text-[var(--shop-forest)] transition-colors duration-300 hover:bg-[var(--shop-butter)]"
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              {ta("startAgain")}
            </button>
          </div>
        </Stage>
        {recap}
      </>
    );
  }

  const [best, ...others] = matches;
  const money = (product: Product) => format.number(toMajor(fromPriceSen(product)), "currency");
  const bestTr = best.product.t[locale];
  const bestHref = `/plants/${bestTr.slug}`;

  return (
    <>
      {/* ------------------------------------------------------- best match */}
      {/* The answer to the question the visitor came with, on the stage they
          answered it on. The photograph is held at its own 4:5 in the arch, so
          none of the plant is cut off whatever the window's shape. */}
      <Stage image={2}>
        <div className="step-in grid flex-1 content-center items-center gap-x-10 gap-y-7 py-4 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-x-16 xl:gap-x-24">
          <div className="lg:col-start-1 lg:row-start-1 lg:self-end">
            <RuledEyebrow className="text-[var(--shop-butter)]" ruleClassName="bg-[var(--shop-butter)]">
              {t("bestMatch")}
              <span aria-hidden="true" className="size-1 rounded-full bg-ink-50/40" />
              <span className="text-[12.5px] font-normal normal-case tracking-normal text-text-secondary">
                {matches.length === 1
                  ? t("resultsHeadingOne")
                  : `${t("resultsHeading", { count: matches.length })} ${t("resultsHeadingAccent")}`}
              </span>
            </RuledEyebrow>
            <h1 className="mt-5 text-balance text-[clamp(2.5rem,1.3rem+4.6vw,5.5rem)] leading-[0.98]">
              <Link href={bestHref} className="link-draw">
                {bestTr.name}
              </Link>
            </h1>
            {/* Several plants here are sold under their botanical name, and
                printing it twice is noise. */}
            {best.product.nameBotanical.toLowerCase() !== bestTr.name.toLowerCase() ? (
              <p className="display-accent mt-2 text-[clamp(1.15rem,1rem+0.7vw,1.6rem)]">
                {best.product.nameBotanical}
              </p>
            ) : null}
          </div>

          <div className="relative mx-auto w-[min(72vw,19rem)] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:w-auto lg:self-center">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[50%_50%_1.5rem_1.5rem/40%_40%_1.5rem_1.5rem] shadow-[0_3rem_5rem_-2.5rem_oklch(0.06_0.03_150/0.95)]"
            />
            {/* The arch is cut with clip-path, not overflow and a radius: a
                rounded overflow clip this large leaves a hairline scratch in
                the picture where the curve meets the straight side. A clip
                would also cut the shadow off, which is why that sits on the
                span above. The name and the button lead to the same page, so
                this one stays out of the tab order. */}
            <Link
              href={bestHref}
              aria-label={bestTr.name}
              tabIndex={-1}
              className="group relative block aspect-[4/5] bg-surface-sunken [clip-path:inset(0_round_50%_50%_1.5rem_1.5rem/40%_40%_1.5rem_1.5rem)] lg:h-[min(64svh,38rem)]"
            >
              <PlantImage
                product={best.product}
                priority
                sizes="(max-width: 1024px) 72vw, 32rem"
                className="transition-transform duration-[1200ms] ease-refined group-hover:scale-[1.04]"
              />
            </Link>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-2.5 rounded-[50%_50%_2rem_2rem/40%_40%_2rem_2rem] border border-[var(--shop-butter)]/35"
            />
            {/* What it wants, hung on the arch. */}
            <span className="absolute -left-3 bottom-[22%] flex items-center gap-2 rounded-full bg-ink-50 py-2 pl-2.5 pr-4 text-[12.5px] font-semibold text-[var(--shop-forest)] shadow-overlay sm:-left-8">
              <span className="flex size-7 items-center justify-center rounded-full bg-[var(--shop-butter)]">
                <LightIcon level={best.product.attributes.light} className="size-4" />
              </span>
              {tat(lightKeys[best.product.attributes.light])}
            </span>
            <span className="absolute -right-3 top-[30%] flex items-center gap-2 rounded-full bg-ink-50 py-2 pl-2.5 pr-4 text-[12.5px] font-semibold text-[var(--shop-forest)] shadow-overlay sm:-right-8">
              <span className="flex size-7 items-center justify-center rounded-full bg-[oklch(0.9_0.05_235)]">
                <Droplet className="size-4" aria-hidden="true" />
              </span>
              {tat(waterKeys[best.product.attributes.water])}
            </span>
          </div>

          <div className="flex flex-col gap-7 lg:col-start-1 lg:row-start-2 lg:self-start">
            <FitRow fit={best.fit} dark />
            <Cautions match={best} dark />

            <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
              <Link
                href={bestHref}
                className="sheen group inline-flex items-center gap-3 rounded-full bg-ink-50 py-2 pl-7 pr-2 text-[15px] font-semibold text-[var(--shop-forest)] transition-colors duration-300 hover:bg-[var(--shop-butter)]"
              >
                {ta("viewDetails")}
                <span className="flex size-10 items-center justify-center rounded-full bg-[var(--shop-green)] text-ink-50 transition-transform duration-500 ease-refined group-hover:translate-x-0.5">
                  <ArrowRight className="size-4" aria-hidden="true" />
                </span>
              </Link>
              <p className="numeric font-display text-[1.65rem] text-[var(--shop-butter)]">
                <span className="mr-1.5 font-sans text-[13px] font-normal tracking-normal text-text-tertiary">
                  {tp("from")}
                </span>
                {money(best.product)}
              </p>
            </div>
          </div>
        </div>
      </Stage>

      {/* ---------------------------------------------------------- the rest */}
      {others.length > 0 ? (
        <section className="container-page pt-12 md:pt-16">
          <h2 className="text-[clamp(1.375rem,1.15rem+0.8vw,1.75rem)]">{t("alsoFits")}</h2>

          <div className="mt-6 grid gap-5 md:grid-cols-2 md:gap-6">
            {others.map((match) => {
              const tr = match.product.t[locale];
              return (
                <article
                  key={match.product.id}
                  className="flex gap-5 rounded-[1.5rem] border border-border-subtle bg-surface p-4 sm:gap-7 sm:p-5"
                >
                  <Link
                    href={`/plants/${tr.slug}`}
                    aria-label={tr.name}
                    tabIndex={-1}
                    className="group relative block aspect-[4/5] w-[34%] shrink-0 self-start bg-surface-sunken [clip-path:inset(0_round_50%_50%_1rem_1rem/40%_40%_1rem_1rem)] sm:w-44"
                  >
                    <PlantImage
                      product={match.product}
                      sizes="(max-width: 640px) 34vw, 11rem"
                      className="transition-transform duration-[1100ms] ease-refined group-hover:scale-[1.05]"
                    />
                  </Link>

                  <div className="flex min-w-0 flex-1 flex-col py-1">
                    <h3 className="text-[clamp(1.25rem,1.1rem+0.6vw,1.6rem)] leading-tight">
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

                    <div className="mt-5">
                      <FitRow fit={match.fit} />
                    </div>
                    <div className="mt-4">
                      <Cautions match={match} />
                    </div>

                    {/* Cards stretch to the taller of the pair, so the action is
                        pinned to the bottom instead of floating wherever the
                        list happens to end. */}
                    <div className="mt-auto pt-5">
                      <Button asChild variant="outline" className="group">
                        <Link href={`/plants/${tr.slug}`}>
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
              );
            })}
          </div>
        </section>
      ) : null}

      {recap}

      {/* ------------------------------------------------------------- avoid */}
      {avoid.length > 0 ? (
        <section className="container-page pb-12 md:pb-16">
          <div className="rounded-[1.5rem] border border-clay-200 bg-clay-50 p-6 md:p-9">
            <h2 className="flex items-center gap-3 text-xl">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-clay-100 text-clay-700">
                <PawPrint className="size-5" aria-hidden="true" />
              </span>
              {t("avoidHeading")}
            </h2>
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
        </section>
      ) : null}

      <div className="container-page flex flex-wrap gap-3 pb-[var(--spacing-section)]">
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
    </>
  );
}
