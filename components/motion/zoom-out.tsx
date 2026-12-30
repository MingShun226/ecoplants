"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { type ReactNode, useRef } from "react";
import "./zoom-out.css";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t: number) => 1 - (1 - t) ** 3;

/**
 * A close-up that the page backs away from.
 *
 * The middle picture arrives filling the stage, with the caption over it.
 * Scrolling pulls the camera back: the frame closes in on it from all four
 * sides while the picture inside eases smaller, until it is one portrait in a
 * row of three and its neighbours have slid in beside it. The garden at the
 * top of the page is the walk in; this is the look back.
 *
 * The middle picture is laid out at full size and only ever scaled down, so
 * it is sharp at every point of the move.
 *
 * Without script, or with reduced motion, it is a heading over three
 * pictures. `data-live` and every inline style here are written by the
 * script and removed again when it stops.
 */
export function ZoomOut({
  caption,
  left,
  center,
  right,
}: {
  caption: ReactNode;
  left: ReactNode;
  /** Must be able to fill the screen: give it `sizes="100vw"`. */
  center: ReactNode;
  right: ReactNode;
}) {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = root.current;
      if (!el) return;
      const q = (sel: string) => el.querySelector<HTMLElement>(sel);
      const stage = q(".zo-stage");
      const mid = q(".zo-tile--c");
      const zoom = q(".zo-zoom");
      const veil = q(".zo-veil");
      const cap = q(".zo-caption");
      const sideL = q(".zo-tile--l");
      const sideR = q(".zo-tile--r");
      if (!stage || !mid || !zoom || !sideL || !sideR) return;

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        el.dataset.live = "";

        let m = { sw: 0, sh: 0, w: 0, h: 0, gap: 0, drop: 0 };
        const measure = () => {
          const sw = stage.clientWidth;
          const sh = stage.clientHeight;
          const wide = sw >= 768;
          const gap = Math.min(28, Math.max(12, sw * 0.02));
          // Wide: three portraits side by side. Narrow: one in the middle,
          // its neighbours half off either edge.
          let w = wide ? Math.min(0.75 * 0.68 * sh, (sw * 0.9 - 2 * gap) / 3) : sw * 0.64;
          let h = w / 0.75;
          if (h > sh * 0.72) {
            h = sh * 0.72;
            w = h * 0.75;
          }
          m = { sw, sh, w, h, gap, drop: wide ? h * 0.06 : 0 };
          for (const side of [sideL, sideR]) {
            side.style.width = `${w}px`;
            side.style.height = `${h}px`;
            side.style.left = `${(sw - w) / 2}px`;
            side.style.top = `${(sh - h) / 2}px`;
          }
        };

        const render = (p: number) => {
          const { sw, sh, w, h, gap, drop } = m;
          if (!sw) return;

          const e = easeInOut(clamp((p - 0.1) / 0.58));
          mid.style.clipPath = `inset(${((sh - h) / 2) * e}px ${((sw - w) / 2) * e}px round ${24 * e}px)`;
          // Ends a little larger than the frame needs, so it never shows an edge.
          zoom.style.transform = `scale(${lerp(1, Math.max(w / sw, h / sh) * 1.14, e)})`;

          const a = 1 - clamp((p - 0.04) / 0.2);
          if (veil) veil.style.opacity = String(1 - clamp((p - 0.04) / 0.3));
          if (cap) {
            cap.style.opacity = String(a);
            cap.style.visibility = a > 0 ? "visible" : "hidden";
            cap.style.transform = `translate3d(0, ${(1 - a) * -36}px, 0) scale(${1 + (1 - a) * 0.05})`;
          }

          const s = easeOut(clamp((p - 0.34) / 0.5));
          const fade = String(clamp((p - 0.34) / 0.16));
          const away = (1 - s) * sw * 0.42;
          sideL.style.opacity = sideR.style.opacity = fade;
          sideL.style.transform = `translate3d(${-(w + gap) - away}px, ${drop * s}px, 0)`;
          sideR.style.transform = `translate3d(${w + gap + away}px, ${-drop * s}px, 0)`;
        };

        const state = { p: 0 };
        const tween = gsap.to(state, {
          p: 1,
          duration: 1,
          ease: "none",
          paused: true,
          onUpdate: () => render(state.p),
        });
        const st = ScrollTrigger.create({
          trigger: el,
          start: () => `top ${Number.parseFloat(getComputedStyle(stage).top) || 0}px`,
          end: "bottom bottom",
          scrub: 0.5,
          animation: tween,
          invalidateOnRefresh: true,
          onRefresh: () => {
            measure();
            render(state.p);
          },
        });
        measure();
        render(state.p);

        return () => {
          st.kill();
          tween.kill();
          delete el.dataset.live;
          for (const node of [mid, zoom, veil, cap, sideL, sideR]) node?.removeAttribute("style");
        };
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} className="zo">
      <div className="zo-stage container-page">
        <div className="zo-tile zo-tile--l">{left}</div>
        <div className="zo-tile zo-tile--c">
          <div className="zo-zoom">{center}</div>
          <div className="zo-veil" aria-hidden="true" />
        </div>
        <div className="zo-tile zo-tile--r">{right}</div>
        <div className="zo-caption">{caption}</div>
      </div>
    </section>
  );
}
