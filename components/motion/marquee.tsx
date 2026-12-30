import { Fragment } from "react";
import { cn } from "@/lib/utils";

/**
 * A line of short claims drifting sideways.
 *
 * Pure CSS (see `.marquee` in globals.css): two identical tracks sit side by
 * side and each slides exactly its own width, so the seam never shows. The
 * second track is hidden from assistive technology — it is the same words
 * again, there only to fill the gap the first leaves behind.
 *
 * Hovering pauses it, and reduced motion stops it and lets it scroll by hand.
 */
export function Marquee({
  items,
  separator,
  className,
  itemClassName,
  /** Seconds for one full pass. Longer is slower. */
  duration = 48,
}: {
  items: string[];
  separator: React.ReactNode;
  className?: string;
  itemClassName?: string;
  duration?: number;
}) {
  // A short list is repeated inside each track so one track always outruns the
  // widest screen; otherwise the loop would show a gap on a large monitor.
  const filled = items.length < 6 ? [...items, ...items] : items;

  const track = (hidden: boolean) => (
    <div className="marquee-track" aria-hidden={hidden || undefined}>
      {filled.map((item, i) => (
        // The index is the identity: a fixed list, repeated in order.
        <Fragment key={i}>
          <span className={cn("whitespace-nowrap", itemClassName)}>{item}</span>
          <span aria-hidden="true" className="mx-6 flex shrink-0 items-center md:mx-10">
            {separator}
          </span>
        </Fragment>
      ))}
    </div>
  );

  return (
    <div
      className={cn("marquee", className)}
      style={{ "--marquee-duration": `${duration}s` } as React.CSSProperties}
    >
      {track(false)}
      {track(true)}
    </div>
  );
}
