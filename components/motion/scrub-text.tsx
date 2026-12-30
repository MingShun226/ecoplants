"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useMemo, useRef } from "react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * A sentence that inks itself in as it is scrolled through.
 *
 * Each word starts faint and comes up to full strength in reading order, tied
 * to scroll position, so the pace of the sentence is the pace of the reader.
 *
 * It stays one paragraph of real text: the words are spans with ordinary
 * spaces between them, so a screen reader, a copy-paste and a search engine
 * all get the sentence. The faint starting state is set by script, so without
 * JavaScript or with reduced motion the sentence is fully inked from the
 * start.
 *
 * Chinese has no spaces to split on, so it is split by character instead —
 * which is also the unit a Chinese reader's eye moves by.
 */
export function ScrubText({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);

  const { parts, spaced } = useMemo(() => {
    const trimmed = text.trim();
    const hasSpaces = /\s/.test(trimmed);
    return {
      parts: hasSpaces ? trimmed.split(/\s+/) : Array.from(trimmed),
      spaced: hasSpaces,
    };
  }, [text]);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      const words = el.querySelectorAll("[data-word]");

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          words,
          { opacity: 0.16 },
          {
            opacity: 1,
            ease: "none",
            stagger: 0.12,
            scrollTrigger: {
              trigger: el,
              start: "top 82%",
              end: "bottom 48%",
              scrub: 0.4,
            },
          },
        );
      });
    },
    { scope: ref, dependencies: [text] },
  );

  return (
    <p ref={ref} className={className}>
      {parts.map((part, i) => (
        // The index is the identity here: the list is the sentence, in order.
        <span key={i}>
          <span data-word="">{part}</span>
          {spaced && i < parts.length - 1 ? " " : null}
        </span>
      ))}
    </p>
  );
}
