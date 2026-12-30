import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { WhatsAppIcon } from "@/components/brand/primitives";
import { Button } from "@/components/ui/button";
import { getSettings, whatsappUrl } from "@/lib/data/settings";
import { cn } from "@/lib/utils";
import { toMajor } from "@/lib/utils/format";
import { pageAlternates } from "@/lib/seo/alternates";

/**
 * The parts the information pages share — delivery, FAQ, contact, care, about,
 * terms and privacy.
 *
 * These pages are words, so the parts are few: a titled section, a stack of
 * titled cards, a bulleted list, and the WhatsApp button every one of them
 * ends on. All of it renders on the server and none of it needs script.
 */

export type InfoPage = "delivery" | "faq" | "contact" | "care" | "about" | "terms" | "privacy";

/**
 * Title, description and the page's own canonical.
 *
 * The canonical matters: the locale layout sets one that points at the home
 * page, and a page that does not replace it tells a crawler it is a copy of
 * the landing page.
 */
export async function infoMetadata(locale: string, page: InfoPage): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: `info.${page}` });
  return {
    title: t("title"),
    description: t("lead"),
    alternates: pageAlternates(locale, `/${page}`),
  };
}

/**
 * The shop's numbers, ready to drop into a message.
 *
 * They come from settings rather than from the copy, so changing the delivery
 * fee in the panel changes every page that quotes it. A whole number of
 * ringgit is written without ".00".
 */
export async function getInfoValues() {
  const [settings, format] = await Promise.all([getSettings(), getFormatter()]);
  const money = (sen: number) =>
    format.number(toMajor(sen), sen % 100 === 0 ? "currencyWhole" : "currency");

  return {
    settings,
    values: {
      days: settings.guaranteeDays,
      fee: money(settings.standardShippingSen),
      amount: money(settings.freeShippingThresholdSen),
    },
  };
}

export function InfoSection({
  id,
  heading,
  lead,
  className,
  children,
}: {
  /** Makes the section a link target, e.g. `/care#watering`. */
  id?: string;
  heading: string;
  lead?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    // The margin keeps a section reached by its hash clear of the fixed header.
    <section id={id} className={cn("scroll-mt-28 md:scroll-mt-36", className)}>
      <h2 className="text-[clamp(1.5rem,1.2rem+1vw,2rem)]">{heading}</h2>
      {lead ? (
        <p className="mt-3 text-lg leading-relaxed text-text-secondary">{lead}</p>
      ) : null}
      <div className="mt-6">{children}</div>
    </section>
  );
}

/** Titled cards in one bordered stack. `numbered` turns them into steps. */
export function InfoCards({
  items,
  numbered = false,
}: {
  items: { title: string; body: string }[];
  numbered?: boolean;
}) {
  const List = numbered ? "ol" : "ul";
  return (
    <List className="grid gap-px overflow-hidden rounded-[1.5rem] border border-border-subtle bg-border-subtle">
      {items.map((item, i) => (
        <li key={item.title} className="flex gap-5 bg-surface p-6 md:gap-6 md:p-8">
          {numbered ? (
            <span
              aria-hidden="true"
              className="numeric font-display text-3xl leading-none text-clay-600"
            >
              {i + 1}
            </span>
          ) : null}
          <div>
            <h3 className="font-display text-lg">{item.title}</h3>
            <p className="mt-2 leading-relaxed text-text-secondary">{item.body}</p>
          </div>
        </li>
      ))}
    </List>
  );
}

export function InfoList({ items, className }: { items: string[]; className?: string }) {
  return (
    <ul className={cn("space-y-3 leading-relaxed text-text-secondary", className)}>
      {items.map((item) => (
        <li key={item} className="flex gap-3">
          <span aria-hidden="true" className="mt-2.5 size-1 shrink-0 rounded-full bg-clay-500" />
          {item}
        </li>
      ))}
    </ul>
  );
}

/** A quieter panel for the thing a page ends on, or an aside. */
export function InfoPanel({
  heading,
  body,
  className,
  children,
}: {
  heading?: string;
  body?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={cn("rounded-[1.5rem] bg-surface-sunken p-6 md:p-8", className)}>
      {heading ? <h2 className="font-display text-xl">{heading}</h2> : null}
      {body ? <p className="mt-2.5 leading-relaxed text-text-secondary">{body}</p> : null}
      {children}
    </div>
  );
}

/**
 * Terms and privacy: a dated line, then plain titled paragraphs.
 *
 * No cards and no icons. These are the two pages somebody reads to find one
 * sentence, so nothing competes with the headings.
 */
export function InfoProse({
  updated,
  sections,
}: {
  updated: string;
  sections: { title: string; body: string; link?: React.ReactNode }[];
}) {
  return (
    <>
      <p className="text-[13.5px] text-text-tertiary">{updated}</p>
      <div className="mt-8 space-y-10 md:mt-10">
        {sections.map((section) => (
          <section key={section.title}>
            <h2 className="font-display text-xl">{section.title}</h2>
            <p className="mt-3 leading-relaxed text-text-secondary">{section.body}</p>
            {section.link ? (
              <p className="mt-3 text-[14.5px] font-semibold text-[var(--shop-green)] [&_a]:underline-offset-4 [&_a:hover]:underline">
                {section.link}
              </p>
            ) : null}
          </section>
        ))}
      </div>
    </>
  );
}

/** Opens a chat with the shop's number and a first line already written. */
export function WhatsAppButton({
  number,
  message,
  children,
  className,
}: {
  number: string;
  message: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Button asChild size="lg" className={cn("px-7", className)}>
      <a href={whatsappUrl(number, message)} target="_blank" rel="noopener noreferrer">
        <WhatsAppIcon className="size-4" />
        {children}
      </a>
    </Button>
  );
}
