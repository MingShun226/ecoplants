"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowLeft, ArrowRight, ArrowUpRight, Sprout } from "lucide-react";
import Image from "next/image";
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
  /** What shows through the doorway. */
  cover: string | null;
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
/** Scroll progress at which "Step inside" leaves the visitor: doors settled. */
const DOCK = 0.86;
const OPEN_CLIP = "inset(0px 0px 0px 0px round 0px 0px 0px 0px)";

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeInOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;
const easeOut = (t: number) => 1 - (1 - t) ** 3;

interface Origin {
  t: number;
  r: number;
  b: number;
  l: number;
  rad: number;
  cx: number;
  cy: number;
}
const closedClip = (o: Origin) =>
  `inset(${o.t}px ${o.r}px ${o.b}px ${o.l}px round ${o.rad}px ${o.rad}px 0px 0px)`;

/**
 * The garden: the top of the landing page.
 *
 * Three places, and the way between them:
 *
 *   The gate   — the hero. The copy stands beside an arched view down the
 *                nursery path. Scrolling walks through it: the arch opens to
 *                the whole stage, the picture comes closer, and the leaves
 *                around the gate pass on either side.
 *   The court  — one door for each kind of plant the shop has in stock. The
 *                doors arrive out of the depth of the picture as the walk
 *                ends. A door stands ajar under the pointer and opens when it
 *                is chosen.
 *   The room   — the chosen door's plants, one at a time, turned through like
 *                a rack. The chips along the top change room without going
 *                back out.
 *
 * The walk is one number. Scroll position becomes a progress from 0 to 1, and
 * `render` draws the whole scene for that number — clip, camera, leaves,
 * doors — by writing transforms and one clip-path. Nothing in it is laid out
 * again while scrolling.
 *
 * The server sends the still version: hero, then the doors as ordinary links
 * to their category pages. With reduced motion that is what stays, and a door
 * simply swaps its row for its room. Otherwise the script sets `data-live`
 * before the first paint after hydration and the stylesheet re-stages the same
 * markup (see garden.css).
 *
 * `children` is the hero, rendered on the server; `courtHead` the heading
 * above the doors.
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
  const origin = useRef<Origin | null>(null);
  const returnTo = useRef<string | null>(null);

  const [room, setRoom] = useState<string | null>(null);
  const [phase, setPhaseState] = useState<Phase>("idle");
  const phaseRef = useRef<Phase>("idle");
  const setPhase = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhaseState(next);
  }, []);

  const current = rooms.find((r) => r.slug === room) ?? null;

  const doorEl = useCallback(
    (slug: string) =>
      courtRef.current?.querySelector<HTMLElement>(`.g-door[data-slug="${CSS.escape(slug)}"]`) ??
      null,
    [],
  );

  /** Where a door's opening is on the stage, as a clip-path and a centre. */
  const measureDoor = useCallback(
    (slug: string): Origin | null => {
      const stage = stageRef.current;
      const hole = doorEl(slug)?.querySelector(".g-door-hole");
      if (!stage || !hole) return null;
      const s = stage.getBoundingClientRect();
      const r = hole.getBoundingClientRect();
      return {
        t: r.top - s.top,
        r: s.right - r.right,
        b: s.bottom - r.bottom,
        l: r.left - s.left,
        rad: r.width / 2,
        cx: r.left + r.width / 2,
        cy: r.top + r.height / 2,
      };
    },
    [doorEl],
  );

  /** Leave the room at once, with no way back out shown: the visitor has
      scrolled away from the court and the room has nowhere to stand. */
  const closeNow = useCallback(() => {
    if (phaseRef.current === "idle") return;
    const inner = innerRef.current;
    if (inner) {
      gsap.killTweensOf(inner);
      gsap.set(inner, { clearProps: "transform,opacity,transformOrigin" });
    }
    if (roomElRef.current) gsap.killTweensOf(roomElRef.current);
    setPhase("idle");
    setRoom(null);
  }, [setPhase]);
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
        const row = court?.querySelector<HTMLElement>(".g-doors") ?? null;
        const doors = court ? Array.from(court.querySelectorAll<HTMLElement>(".g-door")) : [];
        // Centre doors first, the outer ones after them.
        const order = doors.map((_, i) => Math.abs(i - (doors.length - 1) / 2));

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
            court.style.pointerEvents = p > 0.7 ? "" : "none";
            if (head) {
              const e = easeOut(clamp((p - 0.5) / 0.18));
              head.style.transform = e < 1 ? `translate3d(0, ${(1 - e) * 40}px, 0)` : "";
            }
            doors.forEach((door, i) => {
              const e = easeOut(clamp((p - 0.53 - order[i] * 0.022) / 0.2));
              door.style.opacity = String(e);
              door.style.transform =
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

        // The court leans a few degrees towards the pointer.
        let untilt = () => {};
        if (row && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
          const ry = gsap.quickTo(row, "rotationY", { duration: 0.9, ease: "power3.out" });
          const rx = gsap.quickTo(row, "rotationX", { duration: 0.9, ease: "power3.out" });
          const onMove = (e: globalThis.PointerEvent) => {
            if (state.p < 0.6 || phaseRef.current !== "idle") return;
            ry((e.clientX / window.innerWidth - 0.5) * 9);
            rx((e.clientY / window.innerHeight - 0.5) * -5);
          };
          stage.addEventListener("pointermove", onMove, { passive: true });
          untilt = () => {
            stage.removeEventListener("pointermove", onMove);
            gsap.set(row, { clearProps: "transform" });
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
          for (const node of [clip, photo, leafL, leafR, shade, intro, court, head, ...doors]) {
            node?.removeAttribute("style");
          }
        };
      });
    },
    { scope: root },
  );

  // --------------------------------------------------- through a door, and back
  const enter = useCallback(
    (slug: string) => {
      if (phaseRef.current !== "idle") return;
      returnTo.current = slug;
      if (!live.current) {
        setRoom(slug);
        setPhase("open");
        return;
      }
      origin.current = measureDoor(slug);
      setRoom(slug);
      setPhase("entering");
    },
    [measureDoor, setPhase],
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
    const inner = innerRef.current;
    if (!live.current || !roomEl || !inner) return;

    if (phase === "entering") {
      const o = origin.current;
      if (!o) {
        setPhase("open");
        return;
      }
      const box = inner.getBoundingClientRect();
      const tl = gsap.timeline({
        onComplete: () => {
          gsap.set(inner, { clearProps: "transform,opacity,transformOrigin" });
          gsap.set(roomEl, { clearProps: "clipPath" });
          setPhase("open");
        },
      });
      // The leaves swing first (that is CSS, on the door); the camera leans
      // in; then the room comes out through the doorway and takes the stage.
      tl.fromTo(
        inner,
        { scale: 1, opacity: 1, transformOrigin: `${o.cx - box.left}px ${o.cy - box.top}px` },
        { scale: 1.5, duration: 1.3, ease: "power2.in" },
        0,
      )
        .to(inner, { opacity: 0, duration: 0.5, ease: "power1.in" }, 0.7)
        .fromTo(
          roomEl,
          { clipPath: closedClip(o) },
          { clipPath: OPEN_CLIP, duration: 1.05, ease: "expo.inOut" },
          0.25,
        );
      return () => {
        tl.kill();
      };
    }

    if (phase === "leaving") {
      gsap.set(inner, { clearProps: "transform,opacity,transformOrigin" });
      const slug = returnTo.current;
      const door = slug ? doorEl(slug) : null;
      // On a phone the row scrolls sideways, and the room may have been
      // changed since: bring the door being returned to into view first.
      const wrap = door?.closest<HTMLElement>(".g-doors-wrap");
      const li = door?.parentElement;
      if (wrap && li && wrap.scrollWidth > wrap.clientWidth) {
        wrap.scrollLeft = li.offsetLeft - (wrap.clientWidth - li.offsetWidth) / 2;
      }
      const o = slug ? measureDoor(slug) : null;
      const finish = () => {
        gsap.set(inner, { clearProps: "transform,opacity,transformOrigin" });
        setPhase("idle");
        setRoom(null);
        door?.focus({ preventScroll: true });
      };
      if (!o) {
        finish();
        return;
      }
      const box = inner.getBoundingClientRect();
      const tl = gsap.timeline({ onComplete: finish });
      tl.fromTo(
        roomEl,
        { clipPath: OPEN_CLIP },
        { clipPath: closedClip(o), duration: 0.85, ease: "power3.inOut" },
        0,
      ).fromTo(
        inner,
        { scale: 1.5, opacity: 0, transformOrigin: `${o.cx - box.left}px ${o.cy - box.top}px` },
        { scale: 1, opacity: 1, duration: 1, ease: "power3.out" },
        0.05,
      );
      return () => {
        tl.kill();
      };
    }
  }, [phase, doorEl, measureDoor, setPhase]);

  // Arriving in a room, the keyboard is put on the way back out.
  useEffect(() => {
    if (phase !== "open") return;
    roomElRef.current?.querySelector<HTMLElement>(".g-back")?.focus({ preventScroll: true });
  }, [phase]);

  /** "Step inside": walk the page to the doors, at the scene's own pace. */
  const onStageClick = (e: MouseEvent<HTMLElement>) => {
    const link = (e.target as Element).closest("[data-garden-enter]");
    const st = trigger.current;
    if (!link || !live.current || !st) return;
    e.preventDefault();
    const y = st.start + (st.end - st.start) * DOCK;
    const arrive = () =>
      courtRef.current?.querySelector<HTMLElement>(".g-door")?.focus({ preventScroll: true });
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
            id="doors"
            className="g-court on-forest"
            data-room={current ? phase : undefined}
          >
            <div ref={innerRef} className="g-court-inner container-page">
              {courtHead}
              <div className="g-doors-wrap">
                <ul className="g-doors">
                  {rooms.map((r, i) => (
                    <li
                      key={r.slug}
                      style={{ "--g-turn": i - (rooms.length - 1) / 2 } as CSSProperties}
                    >
                      <Link
                        href={r.href as never}
                        prefetch={false}
                        className="g-door"
                        data-slug={r.slug}
                        data-open={room === r.slug && phase !== "idle" ? "" : undefined}
                        aria-label={`${r.openLabel} (${r.count})`}
                        onClick={(e) => {
                          // A modified click still opens the category page in
                          // a new tab, as a link should.
                          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                          e.preventDefault();
                          enter(r.slug);
                        }}
                      >
                        <span className="g-door-frame">
                          <span className="g-door-hole">
                            {r.cover ? (
                              <Image
                                src={r.cover}
                                alt=""
                                fill
                                sizes="(min-width: 768px) 14vw, 38vw"
                                className="g-door-view"
                              />
                            ) : null}
                            <span className="g-door-glow" />
                            <span className="g-panel g-panel--l">
                              <i className="g-knob" />
                            </span>
                            <span className="g-panel g-panel--r">
                              <i className="g-knob" />
                            </span>
                          </span>
                        </span>
                        <span className="g-door-label">
                          <span className="g-door-num numeric">
                            {String(i + 1).padStart(2, "0")}
                          </span>
                          <span className="g-door-name">{r.name}</span>
                          <span className="g-door-count">{r.count}</span>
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
  /** Coming in through the door: hold the entrances until the room is seen. */
  arriving: boolean;
  onBack: () => void;
  onSwitch: (slug: string) => void;
}) {
  // The place in the rack belongs to the room. Changing room starts again at
  // its first plant, and that is decided while rendering, not after it.
  const [place, setPlace] = useState({ slug: room.slug, index: 0 });
  if (place.slug !== room.slug) setPlace({ slug: room.slug, index: 0 });
  const active = place.slug === room.slug ? place.index : 0;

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

  const hold = arriving ? 0.55 : 0;

  return (
    <div
      ref={ref}
      className="g-room"
      role="region"
      aria-label={room.name}
      onKeyDown={onKeyDown}
    >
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
