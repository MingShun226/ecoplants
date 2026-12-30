import { cn } from "@/lib/utils";

/**
 * Two voices inside a single heading — "Plants that *actually live here*".
 *
 * The lead is the heading face; the accent is the italic serif drawn as its
 * companion, in terracotta (`.display-accent` in globals.css). The reader
 * registers a change of voice rather than a second typeface, which only holds
 * because the italic is a true drawn one and the two were designed together.
 *
 * The accent renders in a `<span>` rather than `<em>` — this is typographic
 * emphasis for the eye, not semantic stress, and `<em>` would make a screen
 * reader read the word differently for no reason.
 */
export function DisplayHeading({
  lead,
  accent,
  as: Tag = "h2",
  size = "md",
  className,
  accentClassName,
}: {
  lead: string;
  accent?: string;
  /** `p` for display type that is not a heading in the document outline. */
  as?: "h1" | "h2" | "h3" | "p";
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
  accentClassName?: string;
}) {
  const scale = {
    sm: "text-display-sm",
    md: "text-display-md",
    lg: "text-display-lg",
    xl: "text-display-xl",
  }[size];

  return (
    <Tag className={cn(scale, "leading-[1.04]", className)}>
      {lead}
      {accent ? (
        <>
          {" "}
          <span className={cn("display-accent", accentClassName)}>
            {accent}
          </span>
        </>
      ) : null}
    </Tag>
  );
}
