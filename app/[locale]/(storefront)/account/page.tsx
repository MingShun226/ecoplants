import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AccountView } from "@/components/features/account-view";
import { redirect } from "@/i18n/navigation";
import { listMyOrders } from "@/lib/account/orders";
import { getSessionCustomer } from "@/lib/account/session";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  // A signed-in page has nothing to index and should not be crawled.
  return { title: t("myAccount"), robots: { index: false, follow: false } };
}

export default async function AccountPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const customer = await getSessionCustomer();
  if (!customer) {
    redirect({ href: "/login", locale });
    // next-intl's redirect throws, but is not typed `never`, so TypeScript
    // cannot see that everything below is unreachable.
    return null;
  }

  return <AccountView customer={customer} orders={await listMyOrders()} />;
}
