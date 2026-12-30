"use client";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  CreditCard,
  Landmark,
  Lock,
  QrCode,
  ShieldCheck,
  ShoppingBag,
  Truck,
  Wallet,
} from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { useState, useTransition } from "react";
import { PlantImage } from "@/components/brand/plant-image";
import { DisplayHeading } from "@/components/brand/display-heading";
import { refreshCart, useCart } from "@/components/features/cart-provider";
import { PhoneField } from "@/components/features/phone-field";
import { formatPhoneInput } from "@/lib/account/phone";
import { AddressField } from "@/components/features/address-field";
import { claimOrder, signUp } from "@/lib/account/actions";
import { placeOrder } from "@/lib/checkout/actions";
import { PENINSULAR_STATES } from "@/lib/checkout/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Link, useRouter } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { useShopSettings } from "@/components/features/settings-provider";
import { toMajor } from "@/lib/utils/format";
import { cn } from "@/lib/utils";

/**
 * Checkout — the one full page in the basket flow. The drawer handles review
 * and quantity; this page exists because entering an address and choosing a
 * payment method needs room and undivided attention.
 *
 * Submitting calls `placeOrder`, which re-reads the cart from the cookie
 * **server-side** and sends nothing but variant ids and quantities. Postgres
 * recomputes every price, the delivery fee and the coverage rule. The totals
 * rendered below are display only and are never what gets charged.
 */

type PaymentMethod = "fpx" | "duitnow" | "ewallet" | "card";

const PAYMENT_METHODS: { value: PaymentMethod; Icon: typeof Landmark; descKey: string }[] = [
  { value: "fpx", Icon: Landmark, descKey: "fpxDesc" },
  { value: "duitnow", Icon: QrCode, descKey: "duitnowDesc" },
  { value: "ewallet", Icon: Wallet, descKey: "ewalletDesc" },
  { value: "card", Icon: CreditCard, descKey: "cardDesc" },
];

export function CheckoutClient({
  defaults,
}: {
  /** From the signed-in customer, or blank for a guest. */
  defaults?: { fullName: string; phone: string };
}) {
  const settings = useShopSettings();
  const t = useTranslations("checkout");
  const tc = useTranslations("cart");
  const ta = useTranslations("actions");
  const ts = useTranslations("shipping");
  const tg = useTranslations("guarantee");
  const tAccount = useTranslations("account");
  const tSize = useTranslations("sizes");
  const format = useFormatter();
  const locale = useLocale() as Locale;
  const { lines, subtotalSen } = useCart();

  const router = useRouter();

  // Controlled, because the address lookup writes into them. They stay fully
  // editable — Google's Malaysian coverage is good in the Klang Valley and
  // patchy off it, and a shopper must always be able to correct or ignore it.
  const [state, setState] = useState<string>("");
  const [city, setCity] = useState("");
  const [postcode, setPostcode] = useState("");
  // Run the prefill through the same formatter, so a returning customer sees
  // their number already grouped rather than as raw digits.
  const [phone, setPhone] = useState(() => formatPhoneInput(defaults?.phone ?? ""));
  const [payment, setPayment] = useState<PaymentMethod>("fpx");

  /*
   * Whether to keep the details as an account.
   *
   * Offered, not assumed. Signing in here is a phone number and a password, so
   * an account made silently from the checkout form would be one the customer
   * has no password for — reachable only through a reset they were never told
   * to expect. Asking costs one tick and one field, and everything else on the
   * form is already what the account would be made of.
   *
   * Only shown to a guest. A signed-in customer already has one.
   */
  const [wantsAccount, setWantsAccount] = useState(false);
  const [password, setPassword] = useState("");
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  /** No prefill means nobody is signed in — the page only passes it for a customer. */
  const isGuest = !defaults;

  const money = (sen: number) => format.number(toMajor(sen), "currency");

  const shippingSen =
    subtotalSen >= settings.freeShippingThresholdSen ? 0 : settings.standardShippingSen;
  const totalSen = subtotalSen + shippingSen;
  const plantCount = lines.reduce((sum, line) => sum + line.qty, 0);
  const toFreeSen = Math.max(0, settings.freeShippingThresholdSen - subtotalSen);
  // How far the basket is toward free delivery, for the bar in the summary.
  const freeProgress =
    settings.freeShippingThresholdSen > 0
      ? Math.min(1, subtotalSen / settings.freeShippingThresholdSen)
      : 1;

  if (lines.length === 0) {
    return (
      <div className="container-page pb-[var(--spacing-section)] pt-6 md:pt-10">
        <div className="mx-auto flex max-w-xl flex-col items-center rounded-[1.75rem] border border-border-subtle bg-surface px-7 py-14 text-center md:py-20">
          <span className="flex size-14 items-center justify-center rounded-full bg-[var(--shop-sage)] text-[var(--shop-green-deep)]">
            <ShoppingBag className="size-6" aria-hidden="true" />
          </span>
          <DisplayHeading as="h1" lead={tc("emptyTitle")} size="sm" className="mt-7" />
          <p className="mt-4 max-w-sm text-[15.5px] leading-relaxed text-text-secondary">
            {tc("emptyBody")}
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg">
              <Link href="/plants">{ta("shopPlants")}</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/quiz">{ta("takeQuiz")}</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Where this page sits in the purchase. Only the first is ever current here;
  // the other two are shown so the length of the road is visible from its start.
  const steps = [t("stepDetails"), t("stepPayment"), t("stepDone")];

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        const data = new FormData(e.currentTarget);
        const field = (name: string) => String(data.get(name) ?? "").trim();

        start(async () => {
          // Only ids and quantities cross this line, and they come from the
          // cookie server-side — not from anything rendered on this page. The
          // totals above are display; the database recomputes all of them.
          const result = await placeOrder({
            fullName: field("name"),
            email: field("email"),
            phone,
            line1: field("address1"),
            line2: field("address2"),
            city: field("city"),
            postcode: field("postcode"),
            state,
          });

          if (!result.ok) {
            setError(result.error);
            return;
          }

          /*
           * The order first, the account second, and never the other way round.
           *
           * The order is the thing the customer came for and the thing that
           * holds their plants. If making the account fails — the number is
           * already registered, the password is too short, Supabase is having a
           * moment — the order still stands and they carry on to payment with a
           * note. An account is a convenience; losing an order to it would not
           * be a trade worth making.
           */
          if (isGuest && wantsAccount) {
            const created = await signUp(phone, password, field("name"));
            if (created.ok) {
              // Signed in as of this call, so the order can be moved onto the
              // new account and show up in their order history.
              await claimOrder(result.orderId);
            } else {
              // A toast rather than a message on this page: the next line
              // navigates to payment, and anything rendered here goes with it.
              // The order succeeded, so this is a note, not an error.
              toast.warning(t("accountNotCreated", { reason: created.error }), {
                duration: 9000,
              });
            }
          }

          // The server already dropped the cart cookie; this tells the store to
          // look again, so the header badge empties before the page changes.
          refreshCart();
          router.push(`/pay/${result.orderId}?method=${payment}`);
        });
      }}
      className="container-page pb-[var(--spacing-section)] pt-6 md:pt-9"
    >
      {/* ----------------------------------------------------------- header */}
      <Link
        href="/plants"
        className="group inline-flex items-center gap-2 text-[13px] font-medium text-text-tertiary transition-colors hover:text-text-primary"
      >
        <ArrowLeft
          className="size-3.5 transition-transform duration-300 ease-refined group-hover:-translate-x-0.5"
          aria-hidden="true"
        />
        {t("keepShopping")}
      </Link>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <DisplayHeading as="h1" lead={t("title")} size="md" />

        <ol aria-label={t("stepsLabel")} className="flex items-center gap-2.5 text-[13px] sm:gap-3.5">
          {steps.map((label, i) => (
            <li
              key={label}
              aria-current={i === 0 ? "step" : undefined}
              className="flex items-center gap-2.5 sm:gap-3.5"
            >
              {i > 0 ? <span aria-hidden="true" className="h-px w-5 bg-border-default sm:w-9" /> : null}
              <span
                className={cn(
                  "numeric flex size-7 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold",
                  i === 0
                    ? "bg-[var(--shop-green)] text-ink-50"
                    : "border border-border-default text-text-tertiary",
                )}
              >
                {i + 1}
              </span>
              {/* On a phone only the current step is named; three labels do not
                  fit beside three numbers at 390px. */}
              <span
                className={cn(
                  "font-medium",
                  i === 0 ? "text-text-primary" : "hidden text-text-tertiary sm:inline",
                )}
              >
                {label}
              </span>
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 md:mt-10 lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-8 xl:gap-12">
        <div className="flex flex-col gap-5 md:gap-6">
          <Section step={1} title={t("contactHeading")} lead={t("contactLead")}>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                id="name"
                label={t("fullName")}
                autoComplete="name"
                defaultValue={defaults?.fullName}
                required
              />
              <PhoneField
                id="checkout-phone"
                value={phone}
                onChange={setPhone}
                label={t("phone")}
                hint={t("phoneHint")}
              />
              <div className="sm:col-span-2">
                <Field
                  id="email"
                  label={t("email")}
                  type="email"
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            {/* Guests only — a signed-in customer has one already. */}
            {isGuest ? (
              <div
                className={cn(
                  "mt-6 rounded-2xl border px-5 py-4 transition-colors duration-300",
                  wantsAccount
                    ? "border-[var(--shop-green)] bg-leaf-50"
                    : "border-border-subtle bg-surface-sunken",
                )}
              >
                <label className="flex cursor-pointer items-start gap-3.5">
                  <input
                    type="checkbox"
                    checked={wantsAccount}
                    onChange={(e) => setWantsAccount(e.target.checked)}
                    className="mt-0.5 size-[1.125rem] shrink-0 accent-[var(--shop-green)]"
                  />
                  <span>
                    <span className="block text-[14.5px] font-semibold">{t("createAccount")}</span>
                    <span className="mt-1 block text-[13px] leading-relaxed text-text-secondary">
                      {t("createAccountLead")}
                    </span>
                  </span>
                </label>

                {wantsAccount ? (
                  <div className="rise-in mt-5 max-w-sm">
                    <Field
                      id="account-password"
                      label={t("choosePassword")}
                      type="password"
                      autoComplete="new-password"
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <p className="mt-2 text-xs leading-relaxed text-text-tertiary">
                      {t("passwordHint")}
                    </p>
                  </div>
                ) : null}
              </div>
            ) : null}
          </Section>

          <Section step={2} title={t("deliveryHeading")} lead={t("deliveryLead")}>
            <div className="grid gap-5 sm:grid-cols-2">
              {/* The street, with Google's suggestions under it. Choosing one
                  fills the town, postcode and state below — which is most of
                  this form, and the part a shopper on a phone gets wrong. */}
              <div className="sm:col-span-2">
                <AddressField
                  id="address1"
                  label={t("address1")}
                  hint={t("address1Hint")}
                  onResolved={(found) => {
                    setCity(found.city);
                    setPostcode(found.postcode);
                    // Null where Google returned Sabah, Sarawak or a name we do
                    // not know. Leaving the picker alone is right: it has no
                    // option for those, and the shopper needs to see that.
                    if (found.state) setState(found.state);
                  }}
                />
              </div>
              <div className="sm:col-span-2">
                <Field id="address2" label={t("address2")} autoComplete="address-line2" />
              </div>
              <Field
                id="city"
                label={t("city")}
                autoComplete="address-level2"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                required
              />
              <Field
                id="postcode"
                label={t("postcode")}
                inputMode="numeric"
                pattern="[0-9]{5}"
                maxLength={5}
                autoComplete="postal-code"
                value={postcode}
                onChange={(e) => setPostcode(e.target.value)}
                required
              />

              <div className="flex flex-col gap-2 sm:col-span-2">
                <Label htmlFor="state">{t("state")}</Label>
                <Select value={state} onValueChange={setState}>
                  <SelectTrigger id="state">
                    <SelectValue placeholder={t("statePlaceholder")} />
                  </SelectTrigger>
                  <SelectContent>
                    {PENINSULAR_STATES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Coverage is stated plainly rather than enforced after the fact:
                the state list only contains places we actually deliver to. */}
            <p className="mt-6 flex gap-3 rounded-2xl bg-surface-sunken px-5 py-4 text-[13.5px] leading-relaxed text-text-secondary">
              <Truck className="mt-0.5 size-4 shrink-0 text-[var(--shop-green)]" aria-hidden="true" />
              {ts("peninsular")}
            </p>
          </Section>

          <Section step={3} title={t("paymentHeading")} lead={t("paymentLead")}>
            <div className="grid gap-3 sm:grid-cols-2">
              {PAYMENT_METHODS.map(({ value, Icon, descKey }) => {
                const selected = payment === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setPayment(value)}
                    aria-pressed={selected}
                    className={cn(
                      "flex items-start gap-3.5 rounded-[1.125rem] border p-4 text-left transition-[border-color,background-color,box-shadow] duration-300 ease-refined",
                      selected
                        ? "border-[var(--shop-green)] bg-leaf-50 shadow-[0_0_0_4px_color-mix(in_oklch,var(--shop-green)_14%,transparent)]"
                        : "border-border-subtle bg-surface hover:border-border-strong",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors duration-300",
                        selected
                          ? "bg-[var(--shop-green)] text-ink-50"
                          : "bg-surface-sunken text-text-secondary",
                      )}
                    >
                      <Icon className="size-[18px]" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14.5px] font-semibold">{t(value)}</span>
                      <span className="mt-0.5 block text-[13px] leading-relaxed text-text-secondary">
                        {t(descKey)}
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors duration-300",
                        selected
                          ? "border-[var(--shop-green)] bg-[var(--shop-green)] text-ink-50"
                          : "border-border-strong",
                      )}
                    >
                      {selected ? <Check className="size-3" strokeWidth={3.5} /> : null}
                    </span>
                  </button>
                );
              })}
            </div>

            <p className="mt-5 flex gap-2.5 text-[12.5px] leading-relaxed text-text-tertiary">
              <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              {t("gatewayNotice")}
            </p>
          </Section>
        </div>

        {/* --- order summary -------------------------------------------- */}
        {/* The one dark object on the page. Everything to its left is a
            question; this is the answer being built — what is being bought,
            what it costs, and the button that commits to it. */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="on-forest overflow-hidden rounded-[1.75rem]">
            <div className="flex items-baseline justify-between gap-4 px-6 pt-6 md:px-7 md:pt-7">
              <h2 className="text-xl">{tc("summary")}</h2>
              <p className="text-[13px] text-text-tertiary">
                {tAccount("orderItems", { count: plantCount })}
              </p>
            </div>

            <ul className="mt-4 max-h-[19rem] overflow-y-auto px-6 md:px-7">
              {lines.map((line) => {
                const tr = line.product.t[locale];
                return (
                  <li
                    key={line.variant.id}
                    className="flex items-center gap-4 border-b border-border-subtle py-3.5 last:border-b-0"
                  >
                    <span className="relative shrink-0">
                      <span className="relative block size-16 overflow-hidden rounded-xl bg-surface">
                        <PlantImage product={line.product} sizes="64px" />
                      </span>
                      <span className="numeric absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-[var(--shop-butter)] text-[11px] font-semibold text-[var(--shop-forest)]">
                        {line.qty}
                      </span>
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate text-[15px] font-medium">{tr.name}</span>
                      <span className="text-[12px] text-text-tertiary">
                        {tSize(line.variant.sizeKey)}
                      </span>
                    </span>
                    <span className="numeric shrink-0 text-[14.5px] font-medium">
                      {money(line.variant.priceSen * line.qty)}
                    </span>
                  </li>
                );
              })}
            </ul>

            {/* How close the basket is to free delivery — the one number here
                a shopper can still change. */}
            <div className="mx-6 mt-2 rounded-2xl bg-surface px-4 py-3.5 md:mx-7">
              <p className="flex items-center gap-2.5 text-[13px] leading-snug text-text-secondary">
                <Truck className="size-4 shrink-0 text-[var(--shop-butter)]" aria-hidden="true" />
                {toFreeSen === 0
                  ? tc("freeShippingReached")
                  : tc("freeShippingRemaining", { amount: money(toFreeSen) })}
              </p>
              <div
                className="mt-3 h-1 overflow-hidden rounded-full bg-ink-50/15"
                role="progressbar"
                aria-label={tc("freeShippingProgress")}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(freeProgress * 100)}
              >
                <div
                  className="h-full origin-left rounded-full bg-[var(--shop-butter)] transition-transform duration-700 ease-refined"
                  style={{ transform: `scaleX(${freeProgress})` }}
                />
              </div>
            </div>

            <dl className="space-y-3 px-6 pt-6 text-[14.5px] md:px-7">
              <div className="flex justify-between">
                <dt className="text-text-secondary">{tc("subtotal")}</dt>
                <dd className="numeric">{money(subtotalSen)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-text-secondary">{tc("delivery")}</dt>
                <dd className="numeric">
                  {shippingSen === 0 ? tc("free") : money(shippingSen)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between border-t border-border-subtle pt-4">
                <dt className="text-[15px] font-semibold">{tc("total")}</dt>
                <dd className="numeric font-display text-[1.75rem] leading-none text-[var(--shop-butter)]">
                  {money(totalSen)}
                </dd>
              </div>
            </dl>

            <div className="px-6 pb-6 pt-6 md:px-7 md:pb-7">
              {error ? (
                <p
                  role="alert"
                  className="mb-4 rounded-xl border border-[var(--shop-butter)]/45 bg-ink-50/10 px-4 py-3 text-[13.5px] leading-relaxed text-ink-50"
                >
                  {error}
                </p>
              ) : null}
              <Button
                type="submit"
                size="lg"
                className="group w-full bg-ink-50 text-[var(--shop-forest)] hover:bg-[var(--shop-butter)]"
                disabled={pending}
              >
                {pending ? t("placingOrder") : t("placeOrder")}
                {pending ? null : (
                  <ArrowRight
                    className="size-4 transition-transform duration-300 ease-refined group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                )}
              </Button>
              <p className="mt-3 text-center text-[12px] leading-relaxed text-text-tertiary">
                {t("submitNotice")}
              </p>
            </div>

            <ul className="space-y-3 border-t border-border-subtle px-6 py-5 text-[13px] md:px-7">
              <li className="flex gap-3 text-text-secondary">
                <ShieldCheck
                  className="mt-px size-4 shrink-0 text-[var(--shop-butter)]"
                  aria-hidden="true"
                />
                {tg("headline", { days: settings.guaranteeDays })}
              </li>
              <li className="flex gap-3 text-text-secondary">
                <Truck className="mt-px size-4 shrink-0 text-[var(--shop-butter)]" aria-hidden="true" />
                {ts("freeOver", {
                  amount: format.number(
                    toMajor(settings.freeShippingThresholdSen),
                    "currencyWhole",
                  ),
                })}
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </form>
  );
}

/** One question the form asks, as a card with its number. */
function Section({
  step,
  title,
  lead,
  children,
}: {
  step: number;
  title: string;
  lead?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-[1.5rem] border border-border-subtle bg-surface p-5 sm:p-7 md:p-9">
      <div className="flex items-center gap-4">
        <span
          aria-hidden="true"
          className="numeric flex size-10 shrink-0 items-center justify-center rounded-full bg-[var(--shop-sage)] font-display text-[15px] text-[var(--shop-green-deep)]"
        >
          {step}
        </span>
        <div>
          <h2 className="text-xl leading-tight">{title}</h2>
          {lead ? <p className="mt-0.5 text-[13.5px] text-text-secondary">{lead}</p> : null}
        </div>
      </div>
      <div className="mt-7">{children}</div>
    </section>
  );
}

function Field({
  id,
  label,
  hint,
  ...props
}: { id: string; label: string; hint?: string } & React.ComponentProps<"input">) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} name={id} {...props} />
      {hint ? <p className="text-xs text-text-tertiary">{hint}</p> : null}
    </div>
  );
}
