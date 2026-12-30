"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/**
 * Sign in / Create an account, as one control.
 *
 * The two screens share a layout and differ by one field, so they read better
 * as two states of the same card than as two pages that link to each other in
 * small print. They stay separate routes — the back button and a pasted link
 * both behave — and this is only the switch between them.
 *
 * The thumb is one element that slides, rather than a background on whichever
 * link is active, so the change is a movement the eye can follow.
 */
export function AuthTabs() {
  const t = useTranslations("account");
  const pathname = usePathname();
  const onSignUp = pathname.startsWith("/signup");

  const tab = (active: boolean) =>
    cn(
      "relative z-10 flex h-10 items-center justify-center rounded-full px-3 text-center text-[13.5px] font-semibold transition-colors duration-300",
      active ? "text-ink-50" : "text-text-secondary hover:text-text-primary",
    );

  return (
    <nav
      aria-label={t("tabsLabel")}
      className="relative grid grid-cols-2 rounded-full border border-border-subtle bg-surface-sunken p-1"
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-[var(--shop-green)] shadow-sm transition-transform duration-500 ease-refined",
          onSignUp && "translate-x-full",
        )}
      />
      <Link href="/login" aria-current={onSignUp ? undefined : "page"} className={tab(!onSignUp)}>
        {t("signIn")}
      </Link>
      <Link href="/signup" aria-current={onSignUp ? "page" : undefined} className={tab(onSignUp)}>
        {t("signUp")}
      </Link>
    </nav>
  );
}
