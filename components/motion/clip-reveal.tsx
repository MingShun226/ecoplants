"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRef } from "react";
import { cn } from "@/lib/utils";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * A picture uncovered from one edge as it enters the viewport.
 *
 * The frame's clip-path opens while the content inside eases back from a
 * slight enlargement, so the photograph reads as being revealed rather than
 * as fading up. Plays once: a picture that re-covers itself when you scroll
 * back is a demo, not a shop.
 *
 * The covered state is written by script, never by the server. With no
 * JavaScript, or with reduced motion, the picture is simply there.
 */
export function ClipReveal({
  children,
  className,
  from = "bottom",
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  /** The edge the cover retreats towards. */
  from?: "bottom" | "left" | "right";
  delay?: number;
}) {
  const frame = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = frame.current;
      const inner = el?.firstElementChild;
      if (!el || !inner) return;

      const covered = {
        bottom: "inset(100% 0% 0% 0%)",
        left: "inset(0% 100% 0% 0%)",
        right: "inset(0% 0% 0% 100%)",
      }[from];

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.set(el, { clipPath: covered });
        gsap.set(inner, { scale: 1.18 });

        const tl = gsap.timeline({
          paused: true,
          delay,
          defaults: { duration: 1.4, ease: "expo.out" },
        });
        tl.to(el, { clipPath: "inset(0% 0% 0% 0%)" }, 0).to(inner, { scale: 1 }, 0);

        ScrollTrigger.create({
          trigger: el,
          // The trigger is measured on the element's box, which the clip does
          // not change, so a fully covered picture still fires.
          start: "top 88%",
          once: true,
          onEnter: () => tl.play(),
        });
      });
    },
    { scope: frame },
  );

  return (
    <div ref={frame} className={cn("overflow-hidden", className)}>
      <div className="h-full w-full will-change-transform">{children}</div>
    </div>
  );
}
