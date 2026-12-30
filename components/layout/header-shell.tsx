"use client";

import { useSyncExternalStore } from "react";

/**
 * The header's chrome: a fixed cream bar with the claims strip above the nav.
 *
 * One look everywhere, with one change on scroll: once the page has moved, the
 * claims strip folds away and the bar picks up a shadow, so the nav costs less
 * of the screen while reading and all of it is there at the top of a page.
 * The fold animates `grid-template-rows` from 1fr to 0fr, which lets a row of
 * unknown height collapse without measuring it.
 *
 * A hairline along the bottom edge fills with how far down the page you are.
 * That part is a CSS scroll timeline (`.scroll-progress`), not script.
 *
 * A client component for two reasons: the scroll position, and the scroll-lock
 * gap it mirrors (see the style below).
 */
function subscribe(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
}

export function HeaderShell({
  children,
  strip,
}: {
  children: React.ReactNode;
  strip: React.ReactNode;
}) {
  // A boolean snapshot, so React re-renders only when the threshold is
  // crossed and not on every scroll event.
  const scrolled = useSyncExternalStore(
    subscribe,
    () => window.scrollY > 32,
    () => false,
  );

  return (
    <header
      // Radix scroll-lock (selects, sheets) hides the page scrollbar and pads
      // <body> to compensate — but a fixed element sits outside <body>'s
      // padding, so without the same gap its centred content slides right while
      // the lock is held. react-remove-scroll publishes the gap as
      // --removed-body-scroll-bar-size; mirror it here.
      style={{ paddingRight: "var(--removed-body-scroll-bar-size, 0px)" }}
      data-scrolled={scrolled || undefined}
      className="group/header fixed inset-x-0 top-0 z-50 border-b border-border-subtle bg-canvas/94 text-text-primary backdrop-blur-lg transition-shadow duration-500 ease-refined data-[scrolled]:shadow-[0_10px_30px_-18px_oklch(0.28_0.02_55/0.35)]"
    >
      <div className="hidden grid-rows-[1fr] bg-[var(--shop-forest)] text-ink-50 transition-[grid-template-rows] duration-500 ease-refined group-data-[scrolled]/header:grid-rows-[0fr] md:grid">
        <div className="min-h-0 overflow-hidden">{strip}</div>
      </div>
      {children}
      <span
        aria-hidden="true"
        className="scroll-progress pointer-events-none absolute inset-x-0 -bottom-px h-0.5 bg-clay-600"
      />
    </header>
  );
}

/** The header is fixed, so every route needs its height back as flow space. */
export function HeaderSpacer() {
  return <div aria-hidden="true" className="h-16 md:h-[7rem]" />;
}
