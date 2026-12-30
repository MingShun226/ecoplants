"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRef } from "react";
import { cn } from "@/lib/utils";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * A photograph that travels slower than the page.
 *
 * The frame clips; the layer inside it is taller than the frame by `overscan`
 * on each side and slides through that slack as the frame crosses the
 * viewport. The travel is kept inside the slack, so the frame never shows an
 * empty edge however fast the page moves.
 *
 * Scrubbed rather than triggered: the offset is a function of scroll position,
 * so scrolling back up plays it backwards and there is no state to get stuck.
 *
 * Under `prefers-reduced-motion` nothing is registered and the layer rests
 * centred, which is also what the server renders.
 */
export function Parallax({
  children,
  className,
  /** How far the layer drifts, as a percentage of the frame's height. */
  travel = 8,
}: {
  children: React.ReactNode;
  className?: string;
  travel?: number;
}) {
  const frame = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const layer = frame.current?.firstElementChild;
      if (!layer) return;

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // The layer is 124% of the frame, so `travel` percent of the frame is
        // travel / 1.24 percent of the layer.
        const y = travel / 1.24;
        gsap.fromTo(
          layer,
          { yPercent: -y },
          {
            yPercent: y,
            ease: "none",
            scrollTrigger: {
              trigger: frame.current,
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          },
        );
      });
    },
    { scope: frame },
  );

  return (
    <div ref={frame} className={cn("relative overflow-hidden", className)}>
      <div className="absolute inset-x-0 -inset-y-[12%] will-change-transform">{children}</div>
    </div>
  );
}
