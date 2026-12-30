"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Image, { type StaticImageData } from "next/image";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export type Step = {
  title: string;
  body: string;
  image: StaticImageData;
};

/**
 * Three steps told by scrolling.
 *
 * On a wide screen the photograph holds still on the left while the steps
 * pass on the right; as each step reaches the middle of the screen its
 * picture wipes up over the last one and a rail beside the text fills. The
 * picture is held by `position: sticky`, not by a script pinning the page, so
 * the scroll is never taken away from the reader.
 *
 * On a phone there is no room for two columns, and each step simply carries
 * its own picture.
 *
 * The server renders every step at full strength. Dimming the steps that are
 * not current only begins once the script is running, so without it this is
 * an ordinary numbered list with a photograph beside it.
 */
export function StickySteps({ steps }: { steps: Step[] }) {
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [live, setLive] = useState(false);

  useGSAP(
    () => {
      const el = root.current;
      if (!el) return;

      const mm = gsap.matchMedia();
      // Only where the two columns exist; on a phone nothing is tracked.
      mm.add("(min-width: 1024px)", () => {
        setLive(true);
        const items = gsap.utils.toArray<HTMLElement>("[data-step]", el);
        items.forEach((item, i) => {
          ScrollTrigger.create({
            trigger: item,
            start: "top 58%",
            end: "bottom 58%",
            onToggle: (self) => {
              if (self.isActive) setActive(i);
            },
          });
        });
        return () => setLive(false);
      });

      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          "[data-rail]",
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: "none",
            scrollTrigger: {
              trigger: "[data-steps]",
              start: "top 58%",
              end: "bottom 58%",
              scrub: true,
            },
          },
        );
      });
    },
    { scope: root },
  );

  return (
    <div ref={root} className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-20">
      {/* The held photograph. Decorative: each step says the same in words. */}
      <div className="hidden lg:block" aria-hidden="true">
        <div className="sticky top-28 h-[min(74vh,46rem)] overflow-hidden rounded-[1.5rem] bg-[var(--shop-forest-raised)]">
          {steps.map((step, i) => (
            <div
              key={step.title}
              className="absolute inset-0 transition-[clip-path] duration-[1100ms] ease-refined"
              style={{
                clipPath: i <= active ? "inset(0% 0% 0% 0%)" : "inset(100% 0% 0% 0%)",
                zIndex: i,
              }}
            >
              <Image
                src={step.image}
                alt=""
                fill
                sizes="(min-width: 1024px) 42vw, 0px"
                placeholder="blur"
                className={cn(
                  "object-cover transition-transform duration-[1600ms] ease-refined",
                  i === active ? "scale-100" : "scale-[1.08]",
                )}
              />
            </div>
          ))}
          <span className="numeric absolute bottom-5 left-5 z-10 rounded-full bg-ink-950/55 px-3.5 py-1.5 text-[12px] font-medium tracking-[0.14em] text-ink-50 backdrop-blur-md">
            {String(active + 1).padStart(2, "0")} / {String(steps.length).padStart(2, "0")}
          </span>
        </div>
      </div>

      <ol data-steps className="relative">
        {/* The rail. */}
        <span
          aria-hidden="true"
          className="absolute bottom-0 left-0 top-0 hidden w-px bg-border-default lg:block"
        >
          <span
            data-rail
            className="absolute inset-0 origin-top bg-[var(--shop-butter)]"
          />
        </span>

        {steps.map((step, i) => (
          <li
            key={step.title}
            data-step
            className={cn(
              "flex flex-col justify-center py-7 transition-opacity duration-500 ease-refined first:pt-0 last:pb-0",
              "lg:min-h-[58vh] lg:py-10 lg:pl-14 lg:first:pt-10 lg:last:pb-10",
              live && i !== active ? "lg:opacity-35" : "opacity-100",
            )}
          >
            <span className="numeric font-display text-[clamp(2.75rem,2rem+2.4vw,4.5rem)] leading-none text-[var(--shop-butter)]">
              {String(i + 1).padStart(2, "0")}
            </span>

            <div className="relative mt-5 aspect-[4/3] overflow-hidden rounded-2xl lg:hidden">
              <Image
                src={step.image}
                alt=""
                fill
                sizes="(min-width: 1024px) 0px, 92vw"
                placeholder="blur"
                className="object-cover"
              />
            </div>

            <h3 className="mt-5 text-display-sm leading-[1.08]">{step.title}</h3>
            <p className="mt-3 max-w-md text-[16px] leading-relaxed text-text-secondary md:text-[17px]">
              {step.body}
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}
