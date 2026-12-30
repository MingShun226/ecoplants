import { ShoppingBag } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SignInForm } from "@/components/features/auth-forms";
import { getSessionCustomer } from "@/lib/account/session";
import { redirect } from "@/i18n/navigation";
import { pageAlternates } from "@/lib/seo/alternates";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  return { title: t("signInTitle"), alternates: pageAlternates(locale, "/login") };
}

export default async function LoginPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  // Already signed in? The login page is a dead end.
  if (await getSessionCustomer()) redirect({ href: "/account", locale });

  const t = await getTranslations("account");

  return (
    <div>
      <h1 className="text-[clamp(2rem,1.5rem+1.6vw,2.625rem)] leading-[1.05]">{t("signInTitle")}</h1>
      <p className="mt-3 text-[15.5px] leading-relaxed text-text-secondary">{t("signInLead")}</p>

      <div className="mt-8">
        <SignInForm />
      </div>

      <p className="mt-8 flex gap-3 rounded-2xl border border-border-subtle bg-surface-sunken px-5 py-4 text-[13px] leading-relaxed text-text-secondary">
        <ShoppingBag className="mt-0.5 size-4 shrink-0 text-[var(--shop-green)]" aria-hidden="true" />
        {t("guestNote")}
      </p>
    </div>
  );
}
