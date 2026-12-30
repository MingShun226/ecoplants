"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowLeft, ArrowRight, ArrowUpRight, Sprout } from "lucide-react";
import Image, { getImageProps } from "next/image";
import {
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { preload } from "react-dom";
import { Link } from "@/i18n/navigation";
import { lenisStore } from "@/lib/motion/lenis-store";
import "./garden.css";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export interface GardenPlant {
  id: string;
  name: string;
  botanical: string;
  tagline: string;
  /** Already formatted for the reader's locale. */
  price: string;
  /** More than one size: the price is the lowest of them. */
  hasRange: boolean;
  href: string;
  image: { src: string; alt: string } | null;
  /** "Plant 2 of 5", for a screen reader. */
  position: string;
}

export interface GardenRoom {
  slug: string;
  name: string;
  href: string;
  /** "3 plants". */
  count: string;
  openLabel: string;
  seeAll: string;
  /** The photograph of this part of the nursery: seen through the arch, and
      standing behind the plants once inside. */
  scene: string | null;
  plants: GardenPlant[];
}

export interface GardenLabels {
  back: string;
  rooms: string;
  view: string;
  from: string;
  previous: string;
  next: string;
}

type Phase = "idle" | "entering" | "open" | "leaving";

/** How far the photograph is pushed in beyond filling the stage. */
const ZOOM = 1.24;
const LEAF_RATIO = 901 / 1152;
/** Scroll progress at which "Step inside" leaves the visitor: arches settled. */
const DOCK = 0.86;
/** Scroll progress from which the arches stand still and can be chosen. */
const SETTLED = 0.76;

/** How much larger than its arch a view is drawn. The stylesheet's
    `scale(1.12)` on `.g-vista-view`. */
const VIEW_ZOOM = 1.12;
/** Where the scene stops growing with the arch, as a multiple of just covering
    the stage, and where it comes to rest. The second is the stylesheet's
    `inset: -8%` on `.g-room-scene`. */
const HOLD = 1.1;
const REST = 1.16;
/** The one request the arch and the room's first picture share, so the room
    opens on a file the browser already has. */
const VIEW_SIZES = "(min-width: 768px) 20vw, 62vw";
/** The scene at the size of the stage. Under a scrim, so it can be light. */
const FULL = { sizes: "100vw", quality: 60 } as const;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeInOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const smooth = (t: number) => t * t * (3 - 2 * t);
const within = (v: number, lo: number, hi: number) => (lo > hi ? v : Math.min(hi, Math.max(lo, v)));

/** Everything the walk through an arch needs, measured once before it starts. */
interface Passage {
  /** The stage. */
  sw: number;
  sh: number;
  /** The arch's centre and size on the stage, and its bottom corners. */
  cx: number;
  cy: number;
  w: number;
  h: number;
  rb: number;
  /** The arch's centre inside the court's own box: what the court grows about. */
  ox: number;
  oy: number;
  /** How many times its size the arch has to be before it is the whole stage. */
  grow: number;
  /** The scene at the size that just covers the stage. */
  pw: number;
  ph: number;
  /** How tall the scene is drawn inside the arch, before the view's own zoom. */
  ah: number;
}

/**
 * How large the scene is drawn while the arch is `x` of the way to showing it
 * at full size. Up to there it grows with the arch, as a thing seen through an
 * opening does; past it the curve bends over and holds, so the arch goes on
 * widening around a picture that has already arrived. It never falls below
 * `min(x, 1)`, which is what keeps the opening filled.
 */
function sceneScale(x: number) {
  const bend = 1 + (HOLD - 1) * 2;
  if (x <= 1) return x;
  if (x >= bend) return HOLD;
  return x - (x - 1) ** 2 / (2 * (bend - 1));
}

/**
 * The garden: the top of the landing page.
 *
 * Three places, and the way between them:
 *
 *   The gate   — the hero. The copy stands beside an arched view down the
 *                nursery path. Scrolling walks through it: the arch opens to
 *                the whole stage, the picture comes closer, and the leaves
 *                around the gate pass on either side.
 *   The court  — one arch for each kind of plant the shop has in stock, each
 *                a window onto that part of the nursery. They arrive out of
 *                the depth of the picture as the walk ends, lean with the
 *                pointer, and light up when looked at.
 *   The room   — choosing an arch walks through it: the arch grows until it
 *                is the whole stage, and the part of the nursery it showed
 *                is now the place the visitor is standing. Its plants are
 *                shown one at a time, turned through like a rack. The chips
 *                along the top change room without going back out.
 *
 * The walk is one number. Scroll position becomes a progress from 0 to 1, and
 * `render` draws the whole scene for that number — clip, camera, leaves,
 * arches — by writing transforms and one clip-path. Nothing in it is laid out
 * again while scrolling. Going through an arch is a second number, drawn the
 * same way by `draw`.
 *
 * The server sends the still version: hero, then the arches as ordinary links
 * to their category pages. With reduced motion that is what stays, and an arch
 * simply swaps the row for its room. Otherwise the script sets `data-live`
 * before the first paint after hydration and the stylesheet re-stages the same
 * markup (see garden.css).
 *
 * `children` is the hero, rendered on the server; `courtHead` the heading
 * above the arches.
 */
export function GardenExperience({
  rooms,
  labels,
  courtHead,
  children,
}: {
  rooms: GardenRoom[];
  labels: GardenLabels;
  courtHead: ReactNode;
  children: ReactNode;
}) {
  const root = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const courtRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const roomElRef = useRef<HTMLDivElement>(null);
  const trigger = useRef<ScrollTrigger | null>(null);
  const live = useRef(false);
  const passage = useRef<Passage | null>(null);
  const flight = useRef<gsap.core.Timeline | null>(null);
  const returnTo = useRef<string | null>(null);
  /** Leans the arches towards a point; set while the stage is live. */
  const lean = useRef<((x: number, y: number, quick?: boolean) => void) | null>(null);

  const [room, setRoom] = useState<string | null>(null);
  const [phase, setPhaseState] = useState<Phase>("idle");
  const phaseRef = useRef<Phase>("idle");
  const setPhase = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhaseState(next);
  }, []);
  /** Ask for a scene at full size as soon as its arch is pointed at, so the
      room has its picture by the time it is walked into. The request is the
      one the room's own <Image> will make, so the browser makes it once. */
  const warmed = useRef(new Set<string>());
  const warmUp = useCallback((scene: string | null) => {
    if (!scene || warmed.current.has(scene)) return;
    warmed.current.add(scene);
    const { props } = getImageProps({ src: scene, alt: "", fill: true, ...FULL });
    preload(props.src, { as: "image", imageSrcSet: props.srcSet, imageSizes: props.sizes });
  }, []);

  const current = rooms.find((r) => r.slug === room) ?? null;

  const vistaEl = useCallback(
    (slug: string) =>
      courtRef.current?.querySelector<HTMLElement>(
        `.g-vista[data-slug="${CSS.escape(slug)}"]`,
      ) ?? null,
    [],
  );

  /** Where an arch stands, and how far it has to grow to become the stage. */
  const measure = useCallback(
    (slug: string): Passage | null => {
      const stage = stageRef.current;
      const inner = innerRef.current;
      const body = vistaEl(slug)?.querySelector<HTMLElement>(".g-vista-body");
      const arch = body?.querySelector<HTMLElement>(".g-vista-arch");
      if (!stage || !inner || !body || !arch) return null;
      // Measured as it will stand once it has stopped leaning, which it is
      // told to do as the walk starts.
      const leaning = body.style.transform;
      body.style.transform = "none";
      const s = stage.getBoundingClientRect();
      const r = arch.getBoundingClientRect();
      const b = inner.getBoundingClientRect();
      body.style.transform = leaning;
      if (!r.width || !r.height) return null;

      const img = arch.querySelector("img");
      const ratio =
        img?.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 16 / 9;
      const pw = Math.max(s.width, s.height * ratio);
      return {
        sw: s.width,
        sh: s.height,
        cx: r.left - s.left + r.width / 2,
        cy: r.top - s.top + r.height / 2,
        w: r.width,
        h: r.height,
        rb: Number.parseFloat(getComputedStyle(arch).borderBottomLeftRadius) || 0,
        ox: r.left - b.left + r.width / 2,
        oy: r.top - b.top + r.height / 2,
        // Wide enough for the stage, and tall enough that the round head of
        // the arch has passed above it.
        grow: 1.03 * Math.max(s.width / r.width, s.height / Math.max(1, r.height - r.width)),
        pw,
        ph: pw / ratio,
        ah: Math.max(r.height, r.width / ratio),
      };
    },
    [vistaEl],
  );

  /**
   * The walk through an arch, at `e` from 0 (standing in the court) to 1
   * (standing in the room).
   *
   * Three things move, and they are one movement. The court grows about the
   * arch, the way a wall does as it is approached. The room is clipped to the
   * arch's outline and so grows with it, until the outline is past every edge
   * of the stage. And the room's scene starts at exactly the size and place
   * the arch showed it, grows with the arch until it fills the stage, then
   * holds while the arch goes on by.
   */
  const draw = useCallback((g: Passage, e: number) => {
    const inner = innerRef.current;
    const roomEl = roomElRef.current;
    if (!inner || !roomEl) return;
    const s = g.grow ** e;
    const along = (s - 1) / (g.grow - 1);
    // Sideways the arch reaches the middle as it reaches full size. Upwards
    // it gets there sooner — by the time it is as tall as the stage.
    const up = clamp((s - 1) / Math.max(0.001, Math.min(g.grow, g.sh / g.h) - 1));
    const cx = lerp(g.cx, g.sw / 2, along);
    const cy = lerp(g.cy, g.sh / 2, up * (2 - up));
    const w = g.w * s;
    const h = g.h * s;

    inner.style.transform = `translate3d(${cx - g.cx}px, ${cy - g.cy}px, 0) scale(${s})`;
    roomEl.style.clipPath = `inset(${cy - h / 2}px ${g.sw - cx - w / 2}px ${g.sh - cy - h / 2}px ${cx - w / 2}px round ${w / 2}px ${w / 2}px ${g.rb * s}px ${g.rb * s}px)`;

    const scene = roomEl.querySelector<HTMLElement>(".g-room-scene");
    if (scene) {
      const k = sceneScale((VIEW_ZOOM * s * g.ah) / g.ph) * lerp(1, REST / HOLD, e);
      const kw = g.pw * k;
      const kh = g.ph * k;
      // On the arch's centre, unless that would leave part of the opening
      // without picture behind it.
      const px = within(cx, Math.min(g.sw, cx + w / 2) - kw / 2, Math.max(0, cx - w / 2) + kw / 2);
      const py = within(cy, Math.min(g.sh, cy + h / 2) - kh / 2, Math.max(0, cy - h / 2) + kh / 2);
      scene.style.transform = `translate3d(${px - g.pw / 2}px, ${py - g.ph / 2}px, 0) scale(${k})`;
    }
    const scrim = roomEl.querySelector<HTMLElement>(".g-room-scrim");
    if (scrim) scrim.style.opacity = String(smooth(clamp((e - 0.28) / 0.6)));
    // The path behind the court comes a little closer too.
    const path = root.current?.querySelector<HTMLElement>(".g-clip");
    if (path) path.style.transform = `scale(${lerp(1, 1.45, e)})`;
  }, []);

  /** Set the pieces up for `draw`. */
  const stand = useCallback((g: Passage) => {
    const inner = innerRef.current;
    const roomEl = roomElRef.current;
    if (inner) inner.style.transformOrigin = `${g.ox}px ${g.oy}px`;
    const scene = roomEl?.querySelector<HTMLElement>(".g-room-scene");
    if (scene) {
      scene.style.inset = "0 auto auto 0";
      scene.style.width = `${g.pw}px`;
      scene.style.height = `${g.ph}px`;
    }
    const path = root.current?.querySelector<HTMLElement>(".g-clip");
    if (path) path.style.transformOrigin = `${g.cx}px ${g.cy}px`;
  }, []);

  /** Hand everything `draw` wrote back to the stylesheet. */
  const release = useCallback(() => {
    flight.current?.kill();
    flight.current = null;
    const inner = innerRef.current;
    if (inner) inner.style.transform = inner.style.transformOrigin = "";
    const roomEl = roomElRef.current;
    if (roomEl) {
      roomEl.style.clipPath = roomEl.style.opacity = "";
      roomEl.querySelector<HTMLElement>(".g-room-scene")?.removeAttribute("style");
      roomEl.querySelector<HTMLElement>(".g-room-scrim")?.removeAttribute("style");
      roomEl.querySelector<HTMLElement>(".g-room-safe")?.style.removeProperty("opacity");
    }
    const path = root.current?.querySelector<HTMLElement>(".g-clip");
    if (path) path.style.transform = path.style.transformOrigin = "";
    courtRef.current?.querySelector("[data-settling]")?.removeAttribute("data-settling");
  }, []);

  /** Leave the room at once, with no way back out shown: the visitor has
      scrolled away from the court and the room has nowhere to stand. */
  const closeNow = useCallback(() => {
    if (phaseRef.current === "idle") return;
    release();
    setPhase("idle");
    setRoom(null);
  }, [release, setPhase]);
  const closeNowRef = useRef(closeNow);
  useEffect(() => {
    closeNowRef.current = closeNow;
  }, [closeNow]);

  // ------------------------------------------------------------- the walk
  useGSAP(
    () => {
      const el = root.current;
      const stage = stageRef.current;
      if (!el || !stage) return;

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const q = <T extends HTMLElement>(sel: string) => el.querySelector<T>(sel);
        const slot = q(".g-slot");
        const clip = q(".g-clip");
        const photo = q(".g-photo");
        if (!slot || !clip || !photo) return;
        const leafL = q(".g-leaf--l");
        const leafR = q(".g-leaf--r");
        const shade = q(".g-shade");
        const intro = q(".g-intro");
        const court = courtRef.current;
        const head = court?.querySelector<HTMLElement>(".g-court-head") ?? null;
        const vistas = court ? Array.from(court.querySelectorAll<HTMLElement>(".g-vista")) : [];
        // The middle arches first, the outer ones after them.
        const order = vistas.map((_, i) => Math.abs(i - (vistas.length - 1) / 2));

        el.dataset.live = "";
        live.current = true;
        ScrollTrigger.config({ ignoreMobileResize: true });

        let m: {
          sw: number;
          sh: number;
          x: number;
          y: number;
          w: number;
          h: number;
          wi: number;
          hi: number;
          s0: number;
          r0: number;
          rb: number;
          out: number;
        } | null = null;

        const measure = () => {
          const sw = stage.clientWidth;
          const sh = stage.clientHeight;
          const w = slot.offsetWidth;
          const h = slot.offsetHeight;
          // The same breakpoint as the <source> in the picture.
          const ratio = window.matchMedia("(min-width: 768px)").matches ? 2048 / 1152 : 1152 / 2048;
          const cover = sw / sh > ratio ? { w: sw, h: sw / ratio } : { w: sh * ratio, h: sh };
          const wi = cover.w * ZOOM;
          const hi = cover.h * ZOOM;
          photo.style.width = `${wi}px`;
          photo.style.height = `${hi}px`;
          m = {
            sw,
            sh,
            x: slot.offsetLeft,
            y: slot.offsetTop,
            w,
            h,
            wi,
            hi,
            // The scale at which the picture just fills the arch: the still
            // layout's own `object-fit: cover`, so going live moves nothing.
            s0: Math.max(w / wi, h / hi),
            r0: Math.min(w / 2, h),
            rb: 24,
            out: Number.parseFloat(getComputedStyle(el).getPropertyValue("--g-leaf-out")) || 0.2,
          };
        };

        const render = (p: number) => {
          if (!m) return;
          const { sw, sh, x, y, w, h, wi, hi, s0, r0, rb, out } = m;

          // The gate opening, and the walk that carries on after it.
          const o = easeInOut(clamp((p - 0.03) / 0.36));
          const push = easeInOutSine(clamp((p - 0.03) / 0.85));
          const k = 1 - o;
          const ct = y * k;
          const cl = x * k;
          const cr = (sw - x - w) * k;
          const cb = (sh - y - h) * k;
          clip.style.clipPath = `inset(${ct}px ${cr}px ${cb}px ${cl}px round ${r0 * k}px ${r0 * k}px ${rb * k}px ${rb * k}px)`;

          // The camera. Its centre and scale follow the clip exactly, so the
          // picture always covers what the clip shows; the push multiplies on
          // top and never lets go of that.
          const cx = lerp(x + w / 2, sw / 2, o);
          const cy = lerp(y + h / 2, sh / 2, o);
          const scale = lerp(s0, 1 / ZOOM, o) * lerp(1, ZOOM, push);
          photo.style.transform = `translate3d(${cx - wi / 2}px, ${cy - hi / 2}px, 0) scale(${scale})`;

          // The leaves hang on the gate's two sides. They grow with it, then
          // pass out of frame as the visitor goes by.
          if (leafL && leafR) {
            const part = clamp((p - 0.2) / 0.42) ** 2;
            if (part >= 1) {
              leafL.style.visibility = leafR.style.visibility = "hidden";
            } else {
              const fh = (sh - ct - cb) * lerp(1, 1.3, o) * lerp(1, 1.7, part);
              const fw = fh * LEAF_RATIO;
              const gone = (out + o * 0.14 + part * 0.9) * fw;
              const fy = sh - cb - fh + part * fh * 0.1;
              const fs = fh / sh;
              const fade = String(1 - clamp((part - 0.75) / 0.25));
              leafL.style.visibility = leafR.style.visibility = "visible";
              leafL.style.opacity = leafR.style.opacity = fade;
              leafL.style.transform = `translate3d(${cl - gone}px, ${fy}px, 0) scale(${fs})`;
              leafR.style.transform = `translate3d(${sw - cr - fw + gone}px, ${fy}px, 0) scale(${fs})`;
            }
          }

          if (intro) {
            const a = 1 - clamp((p - 0.01) / 0.13);
            intro.style.opacity = String(a);
            intro.style.visibility = a > 0 ? "visible" : "hidden";
            intro.style.transform = a < 1 ? `translate3d(0, ${(1 - a) * -44}px, 0)` : "";
          }
          if (shade) shade.style.opacity = String(clamp((p - 0.42) / 0.2));

          if (court) {
            const a = clamp((p - 0.5) / 0.1);
            court.style.opacity = String(a);
            court.style.visibility = a > 0 ? "visible" : "hidden";
            court.style.pointerEvents = p > SETTLED ? "" : "none";
            if (head) {
              const e = easeOut(clamp((p - 0.5) / 0.18));
              head.style.transform = e < 1 ? `translate3d(0, ${(1 - e) * 40}px, 0)` : "";
            }
            vistas.forEach((vista, i) => {
              const e = easeOut(clamp((p - 0.53 - order[i] * 0.022) / 0.2));
              vista.style.opacity = String(e);
              vista.style.transform =
                e < 1 ? `translate3d(0, ${(1 - e) * 7}%, ${(1 - e) * -900}px)` : "";
            });
            // Walking back out to the gate shuts whatever room was open.
            if (p < 0.48) closeNowRef.current();
          }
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
        trigger.current = st;
        measure();
        render(state.p);

        // The copy can change height after the first measure — a web font
        // arriving, a language with longer words — and on a phone the arch
        // takes whatever height is left.
        const watch = new ResizeObserver(() => {
          measure();
          render(state.p);
        });
        watch.observe(slot);

        // Each arch leans a few degrees towards the pointer, and its view
        // drifts the other way inside it: the picture is further off than the
        // wall it is seen through.
        //
        // The pointer only says where to lean to. One loop eases towards
        // that, and writes two transforms per arch on layers of their own —
        // no style is recalculated, nothing is laid out, nothing is painted.
        // The links themselves do not move, so hover cannot flicker as the
        // arches settle under a pointer that has stopped.
        let untilt = () => {};
        if (court && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
          const bodies = Array.from(court.querySelectorAll<HTMLElement>(".g-vista-body"));
          const pans = Array.from(court.querySelectorAll<HTMLElement>(".g-vista-pan"));
          const now = { x: 0, y: 0 };
          const goal = { x: 0, y: 0 };
          let settle = 0.16;
          let frame = 0;
          let last = 0;
          const apply = () => {
            const turn = `rotateX(${(now.y * -5).toFixed(3)}deg) rotateY(${(now.x * 8).toFixed(3)}deg)`;
            const drift = `translate3d(${(now.x * -20).toFixed(2)}px, ${(now.y * -14).toFixed(2)}px, 0) scale(${VIEW_ZOOM})`;
            for (const body of bodies) body.style.transform = turn;
            for (const pan of pans) pan.style.transform = drift;
          };
          const tick = (time: number) => {
            // By time, not by frame: the same ease on a 60 Hz screen and a 144.
            const k = 1 - Math.exp(-Math.min(0.05, (time - last) / 1000) / settle);
            last = time;
            now.x += (goal.x - now.x) * k;
            now.y += (goal.y - now.y) * k;
            if (Math.abs(goal.x - now.x) + Math.abs(goal.y - now.y) < 0.0008) {
              now.x = goal.x;
              now.y = goal.y;
              frame = 0;
            } else {
              frame = requestAnimationFrame(tick);
            }
            apply();
          };
          const to = (x: number, y: number, quick = false) => {
            goal.x = x;
            goal.y = y;
            settle = quick ? 0.07 : 0.16;
            if (!frame) {
              last = performance.now();
              frame = requestAnimationFrame(tick);
            }
          };
          lean.current = to;
          const onMove = (e: globalThis.PointerEvent) => {
            if (state.p < 0.6 || phaseRef.current !== "idle") return;
            to(e.clientX / window.innerWidth - 0.5, e.clientY / window.innerHeight - 0.5);
          };
          stage.addEventListener("pointermove", onMove, { passive: true });
          untilt = () => {
            stage.removeEventListener("pointermove", onMove);
            cancelAnimationFrame(frame);
            lean.current = null;
            for (const node of [...bodies, ...pans]) node.removeAttribute("style");
          };
        }

        return () => {
          untilt();
          watch.disconnect();
          st.kill();
          tween.kill();
          trigger.current = null;
          live.current = false;
          delete el.dataset.live;
          for (const node of [clip, photo, leafL, leafR, shade, intro, court, head, ...vistas]) {
            node?.removeAttribute("style");
          }
        };
      });
    },
    { scope: root },
  );

  // -------------------------------------------------- through an arch, and back
  const enter = useCallback(
    (slug: string) => {
      if (phaseRef.current !== "idle") return;
      returnTo.current = slug;
      if (!live.current) {
        setRoom(slug);
        setPhase("open");
        return;
      }
      passage.current = measure(slug);
      lean.current?.(0, 0, true);
      setRoom(slug);
      setPhase("entering");
    },
    [measure, setPhase],
  );

  const leave = useCallback(() => {
    if (phaseRef.current !== "open") return;
    if (!live.current) {
      setPhase("idle");
      setRoom(null);
      return;
    }
    setPhase("leaving");
  }, [setPhase]);

  const switchRoom = useCallback((slug: string) => {
    returnTo.current = slug;
    setRoom(slug);
  }, []);

  useLayoutEffect(() => {
    const roomEl = roomElRef.current;
    if (!live.current || !roomEl) return;
    const safe = roomEl.querySelector<HTMLElement>(".g-room-safe");

    if (phase === "entering") {
      const g = passage.current;
      if (!g) {
        setPhase("open");
        return;
      }
      const at = { e: 0 };
      stand(g);
      draw(g, 0);
      gsap.set(roomEl, { opacity: 0 });
      gsap.set(safe, { opacity: 0 });
      const tl = gsap.timeline({
        onComplete: () => {
          release();
          setPhase("open");
        },
      });
      flight.current = tl;
      // The room is laid over the arch while the two still look the same;
      // from there it is the room that is seen growing. Its plants and its
      // words come in once there is a room to stand in.
      tl.to(at, { e: 1, duration: 1.35, ease: "power2.inOut", onUpdate: () => draw(g, at.e) }, 0)
        .to(roomEl, { opacity: 1, duration: 0.18, ease: "none" }, 0.14)
        .to(safe, { opacity: 1, duration: 0.55, ease: "power1.out" }, 0.85);
      return () => {
        tl.kill();
      };
    }

    if (phase === "leaving") {
      const slug = returnTo.current;
      const vista = slug ? vistaEl(slug) : null;
      // On a phone the row scrolls sideways, and the room may have been
      // changed since: bring the arch being returned to into view first.
      const wrap = vista?.closest<HTMLElement>(".g-vistas-wrap");
      const li = vista?.parentElement;
      if (wrap && li && wrap.scrollWidth > wrap.clientWidth) {
        wrap.scrollLeft = li.offsetLeft - (wrap.clientWidth - li.offsetWidth) / 2;
      }
      const g = slug ? measure(slug) : null;
      const finish = () => {
        release();
        setPhase("idle");
        setRoom(null);
        vista?.focus({ preventScroll: true });
      };
      if (!g) {
        finish();
        return;
      }
      const at = { e: 1 };
      stand(g);
      draw(g, 1);
      const tl = gsap.timeline({ onComplete: finish });
      flight.current = tl;
      // The same walk, backwards: the plants step aside, the room draws back
      // into its arch, and the arch's own name returns as the room over it
      // thins away. Nothing closes; the visitor is simply outside again.
      tl.to(safe, { opacity: 0, duration: 0.22, ease: "power1.in" }, 0)
        .to(at, { e: 0, duration: 1.05, ease: "power3.inOut", onUpdate: () => draw(g, at.e) }, 0.05)
        .call(() => vista?.setAttribute("data-settling", ""), undefined, 0.74)
        .to(roomEl, { opacity: 0, duration: 0.24, ease: "none" }, 0.86);
      return () => {
        tl.kill();
      };
    }
  }, [phase, draw, measure, release, setPhase, stand, vistaEl]);

  // Arriving in a room, the keyboard is put on the way back out.
  useEffect(() => {
    if (phase !== "open") return;
    roomElRef.current?.querySelector<HTMLElement>(".g-back")?.focus({ preventScroll: true });
  }, [phase]);

  /** "Step inside": walk the page to the arches, at the scene's own pace. */
  const onStageClick = (e: MouseEvent<HTMLElement>) => {
    const link = (e.target as Element).closest("[data-garden-enter]");
    const st = trigger.current;
    if (!link || !live.current || !st) return;
    e.preventDefault();
    const y = st.start + (st.end - st.start) * DOCK;
    const arrive = () =>
      courtRef.current?.querySelector<HTMLElement>(".g-vista")?.focus({ preventScroll: true });
    const lenis = lenisStore.current;
    if (lenis) {
      lenis.scrollTo(y, { duration: 2.8, easing: easeInOut, onComplete: arrive });
    } else {
      window.scrollTo({ top: y, behavior: "smooth" });
      window.addEventListener("scrollend", arrive, { once: true });
    }
  };

  return (
    <section ref={root} className="garden" onClick={onStageClick}>
      <div ref={stageRef} className="g-stage">
        {children}

        {rooms.length > 0 ? (
          <div
            ref={courtRef}
            id="nursery"
            className="g-court on-forest"
            data-room={current ? phase : undefined}
          >
            <div ref={innerRef} className="g-court-inner container-page">
              {courtHead}
              <div className="g-vistas-wrap">
                <ul className="g-vistas" style={{ "--g-n": rooms.length } as CSSProperties}>
                  {rooms.map((r, i) => (
                    <li
                      key={r.slug}
                      style={{ "--g-far": Math.abs(i - (rooms.length - 1) / 2) } as CSSProperties}
                    >
                      <Link
                        href={r.href as never}
                        prefetch={false}
                        className="g-vista"
                        data-slug={r.slug}
                        data-open={room === r.slug && phase !== "idle" ? "" : undefined}
                        aria-label={`${r.openLabel} (${r.count})`}
                        onPointerEnter={() => warmUp(r.scene)}
                        onFocus={() => warmUp(r.scene)}
                        onTouchStart={() => warmUp(r.scene)}
                        onClick={(e) => {
                          // A modified click still opens the category page in
                          // a new tab, as a link should.
                          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                          e.preventDefault();
                          enter(r.slug);
                        }}
                      >
                        {/* The link is what is pointed at and stays put;
                            the body is what is seen, and leans. */}
                        <span className="g-vista-body">
                          <span className="g-vista-arch">
                            {r.scene ? (
                              <span className="g-vista-pan">
                                <Image
                                  src={r.scene}
                                  alt=""
                                  fill
                                  sizes={VIEW_SIZES}
                                  className="g-vista-view"
                                />
                              </span>
                            ) : (
                              <span className="g-vista-empty">
                                <Sprout className="size-12" strokeWidth={1.2} aria-hidden="true" />
                              </span>
                            )}
                            <span className="g-vista-shade" />
                            <span className="g-vista-veil" />
                          </span>
                          <span className="g-vista-label">
                            <span className="g-vista-num numeric">
                              {String(i + 1).padStart(2, "0")}
                            </span>
                            <span className="g-vista-name">{r.name}</span>
                            <span className="g-vista-go">
                              {r.count}
                              <i>
                                <ArrowRight className="size-3.5" aria-hidden="true" />
                              </i>
                            </span>
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {current ? (
              <RoomView
                ref={roomElRef}
                room={current}
                rooms={rooms}
                labels={labels}
                arriving={phase === "entering"}
                onBack={leave}
                onSwitch={switchRoom}
              />
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}

/** Where a card stands, `offset` places from the one being looked at. */
function pose(offset: number): CSSProperties {
  const a = Math.abs(offset);
  const side = Math.sign(offset);
  const near = Math.min(a, 1);
  const far = clamp(a - 1);
  const gone = clamp((a - 2) / 0.6);
  return {
    transform: `translate3d(${side * (66 * near + 38 * far)}%, 0, ${-(300 * near + 210 * far)}px) rotateY(${-side * (42 * near + 6 * far)}deg)`,
    opacity: (1 - 0.5 * near - 0.32 * far) * (1 - gone),
    zIndex: 20 - Math.round(a * 4),
  };
}

function RoomView({
  ref,
  room,
  rooms,
  labels,
  arriving,
  onBack,
  onSwitch,
}: {
  ref: React.Ref<HTMLDivElement>;
  room: GardenRoom;
  rooms: GardenRoom[];
  labels: GardenLabels;
  /** Coming in through the arch: hold the entrances until the room is seen. */
  arriving: boolean;
  onBack: () => void;
  onSwitch: (slug: string) => void;
}) {
  // The place in the rack belongs to the room. Changing room starts again at
  // its first plant, and that is decided while rendering, not after it.
  const [place, setPlace] = useState({ slug: room.slug, index: 0 });
  if (place.slug !== room.slug) setPlace({ slug: room.slug, index: 0 });
  const active = place.slug === room.slug ? place.index : 0;

  // The scene behind the plants, and the one it replaced: changing room lays
  // the new one over the old instead of cutting to it.
  const [scenes, setScenes] = useState<{ slug: string; top: string | null; under: string | null }>(
    { slug: room.slug, top: room.scene, under: null },
  );
  if (scenes.slug !== room.slug) {
    setScenes({ slug: room.slug, top: room.scene, under: scenes.top });
  }
  const [ready, setReady] = useState<string | null>(null);

  const [drag, setDrag] = useState(0);
  const [dragging, setDragging] = useState(false);
  const gesture = useRef<{ x: number; width: number; moved: boolean } | null>(null);
  const swallowClick = useRef(false);

  const total = room.plants.length;
  const plant = room.plants[active];
  const go = (index: number) =>
    setPlace({ slug: room.slug, index: Math.min(total - 1, Math.max(0, index)) });

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const card = e.currentTarget.querySelector<HTMLElement>(".g-card");
    gesture.current = { x: e.clientX, width: card?.offsetWidth || 240, moved: false };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g) return;
    const dx = e.clientX - g.x;
    if (!g.moved) {
      if (Math.abs(dx) < 8) return;
      g.moved = true;
      setDragging(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    let by = dx / (g.width * 0.72);
    // Past either end the rack resists.
    if ((active === 0 && by > 0) || (active === total - 1 && by < 0)) by *= 0.3;
    setDrag(Math.max(-1.2, Math.min(1.2, by)));
  };
  const endGesture = (e: PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const g = gesture.current;
    gesture.current = null;
    if (!g?.moved) return;
    swallowClick.current = true;
    // A drag ends in a click on whatever is under the pointer; this one is
    // not a click. The flag is dropped on the next tick in case none comes.
    setTimeout(() => {
      swallowClick.current = false;
    }, 0);
    setDragging(false);
    setDrag(0);
    const dx = e.clientX - g.x;
    if (!cancelled && Math.abs(dx) > g.width * 0.16) go(active - Math.sign(dx));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") onBack();
    else if (e.key === "ArrowRight") go(active + 1);
    else if (e.key === "ArrowLeft") go(active - 1);
  };

  const hold = arriving ? 0.85 : 0;

  return (
    <div
      ref={ref}
      className="g-room"
      role="region"
      aria-label={room.name}
      onKeyDown={onKeyDown}
    >
      <div className="g-room-scene" aria-hidden="true">
        {scenes.under ? (
          <Image
            key={`under:${scenes.under}`}
            src={scenes.under}
            alt=""
            fill
            {...FULL}
            className="g-room-photo"
          />
        ) : null}
        {room.scene ? (
          <div
            key={room.slug}
            className={scenes.under ? "g-room-layer g-room-layer--in" : "g-room-layer"}
          >
            {/* The arch's own file first, which the browser already has; the
                full-size one over it when it lands. */}
            <Image src={room.scene} alt="" fill sizes={VIEW_SIZES} className="g-room-photo" />
            <Image
              src={room.scene}
              alt=""
              fill
              {...FULL}
              loading="eager"
              className="g-room-photo g-room-photo--full"
              data-ready={ready === room.scene || undefined}
              onLoad={() => setReady(room.scene)}
            />
          </div>
        ) : null}
      </div>
      <div className="g-room-scrim" aria-hidden="true" />

      <div className="g-room-safe container-page">
        <div className="g-room-bar">
          <button type="button" className="g-back" onClick={onBack}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            {labels.back}
          </button>

          {rooms.length > 1 ? (
            <div className="g-chips" role="group" aria-label={labels.rooms}>
              {rooms.map((r) => (
                <button
                  key={r.slug}
                  type="button"
                  className="g-chip"
                  aria-pressed={r.slug === room.slug}
                  onClick={() => onSwitch(r.slug)}
                >
                  {r.name}
                </button>
              ))}
            </div>
          ) : null}

          <span className="g-room-count numeric" aria-hidden="true">
            <b>{String(active + 1).padStart(2, "0")}</b> / {String(total).padStart(2, "0")}
          </span>
        </div>

        <div className="g-room-body">
          <div
            className="g-carousel"
            data-dragging={dragging || undefined}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={(e) => endGesture(e, false)}
            onPointerCancel={(e) => endGesture(e, true)}
            onClickCapture={(e) => {
              if (!swallowClick.current) return;
              swallowClick.current = false;
              e.preventDefault();
              e.stopPropagation();
            }}
          >
            <ul className="g-cards">
              {room.plants.map((p, i) => {
                // Three either side is all the rack can show.
                if (Math.abs(i - active) > 3) return null;
                const isActive = i === active;
                return (
                  <li
                    key={`${room.slug}:${p.id}`}
                    className="g-card"
                    data-active={isActive || undefined}
                    aria-hidden={isActive ? undefined : true}
                    style={pose(i - active + drag)}
                  >
                    <div
                      className="g-card-in"
                      style={{ animationDelay: `${hold + Math.abs(i - active) * 0.09}s` }}
                    >
                      <Link
                        href={p.href as never}
                        className="g-card-link"
                        tabIndex={isActive ? 0 : -1}
                        draggable={false}
                        aria-label={`${labels.view}: ${p.name}`}
                        onClick={(e) => {
                          if (isActive) return;
                          e.preventDefault();
                          go(i);
                        }}
                      >
                        {p.image ? (
                          <Image
                            src={p.image.src}
                            alt={p.image.alt}
                            fill
                            draggable={false}
                            sizes="(min-width: 1024px) 24rem, 62vw"
                            className="object-cover"
                          />
                        ) : (
                          <span className="g-card-empty">
                            <Sprout className="size-16" strokeWidth={1.2} aria-hidden="true" />
                          </span>
                        )}
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <div aria-live="polite">
            <div
              key={`${room.slug}:${plant.id}`}
              className="g-room-copy step-in"
              style={{ animationDelay: `${hold + 0.1}s` }}
            >
              <span className="g-room-eyebrow">{room.name}</span>
              <h3 className="g-room-name">{plant.name}</h3>
              {plant.botanical && plant.botanical.toLowerCase() !== plant.name.toLowerCase() ? (
                <span className="g-room-botanical">{plant.botanical}</span>
              ) : null}
              {plant.tagline ? <p className="g-room-tagline">{plant.tagline}</p> : null}
              <span className="sr-only">{plant.position}</span>
              <div className="g-room-buy">
                <span className="g-room-price numeric">
                  {plant.hasRange ? <small>{labels.from}</small> : null}
                  {plant.price}
                </span>
                <Link href={plant.href as never} className="g-view">
                  {labels.view}
                  <span>
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                  </span>
                </Link>
              </div>
              <Link href={room.href as never} className="g-see-all">
                {room.seeAll}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>

        <div className="g-room-foot">
          <div className="g-arrows">
            <button
              type="button"
              className="g-arrow"
              aria-label={labels.previous}
              disabled={active === 0}
              onClick={() => go(active - 1)}
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              className="g-arrow"
              aria-label={labels.next}
              disabled={active === total - 1}
              onClick={() => go(active + 1)}
            >
              <ArrowRight className="size-4" aria-hidden="true" />
            </button>
          </div>
          {total > 1 ? (
            <div className="g-ticks" aria-hidden="true">
              {room.plants.map((p, i) => (
                <i key={p.id} data-on={i <= active || undefined} />
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
