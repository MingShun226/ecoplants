"use client";

import { LazyMotion, MotionConfig } from "motion/react";
import dynamic from "next/dynamic";
import { TooltipProvider } from "@/components/ui/tooltip";

/**
 * Smooth scrolling is an enhancement to a page that already works, and it is
 * the heaviest thing the shell imported: Lenis, GSAP and ScrollTrigger. Loaded
 * on its own after the page is interactive, none of it sits between a visitor
 * and the first tap. `ssr: false` because it renders nothing and only touches
 * `window`.
 */
const SmoothScroll = dynamic(
  () => import("@/components/layout/smooth-scroll").then((mod) => mod.SmoothScroll),
  { ssr: false },
);

/**
 * The animation engine behind `m.*` components, fetched when first needed
 * rather than shipped with every page. Nothing above the fold depends on it —
 * it drives the search field and the basket drawer, both of which open on a
 * tap.
 */
const loadMotionFeatures = () => import("./motion-features").then((mod) => mod.default);

/**
 * `MotionConfig reducedMotion="user"` enforces the accessibility rule globally
 * rather than per-component.
 *
 * `strict` is deliberately off. It forbids importing the full `motion`
 * namespace, which the vendored ReactBits components in components/reactbits do
 * — keeping those close to upstream so they stay updatable is worth more than
 * the lint-level enforcement. Our own code imports from `motion/react-m`.
 */
export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={loadMotionFeatures}>
      <MotionConfig reducedMotion="user">
        <TooltipProvider delayDuration={200}>
          <SmoothScroll />
          {children}
        </TooltipProvider>
      </MotionConfig>
    </LazyMotion>
  );
}
