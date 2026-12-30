"use client";

import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { signIn, signOut, signUp, updateProfile } from "@/lib/account/actions";
import { PhoneField } from "@/components/features/phone-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link, useRouter } from "@/i18n/navigation";

/**
 * A password field that can be read back.
 *
 * Most of these are typed on a phone, where a mistyped character is invisible
 * and the only feedback is "wrong password". The eye is a button, not an icon:
 * it is reachable by keyboard and says what it will do.
 */
function PasswordField({
  autoComplete,
  minLength,
  hint,
}: {
  autoComplete: "current-password" | "new-password";
  minLength?: number;
  hint?: string;
}) {
  const t = useTranslations("account");
  const [visible, setVisible] = useState(false);

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor="password">{t("password")}</Label>
      <div className="relative">
        <Input
          id="password"
          name="password"
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          minLength={minLength}
          required
          className="pr-12"
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? t("hidePassword") : t("showPassword")}
          aria-pressed={visible}
          className="absolute inset-y-0 right-1 my-auto flex size-10 items-center justify-center rounded-full text-text-tertiary transition-colors hover:text-text-primary"
        >
          {visible ? (
            <EyeOff className="size-[18px]" aria-hidden="true" />
          ) : (
            <Eye className="size-[18px]" aria-hidden="true" />
          )}
        </button>
      </div>
      {hint ? <p className="text-xs text-text-tertiary">{hint}</p> : null}
    </div>
  );
}

/** What went wrong, where the eye already is: directly above the button. */
function FormError({ children }: { children: string }) {
  return (
    <p
      role="alert"
      className="rounded-xl border border-danger/30 bg-danger-soft px-4 py-3 text-[13.5px] leading-relaxed"
    >
      {children}
    </p>
  );
}

/** The submit: full width, with the arrow that leans forward on hover. */
function SubmitButton({ pending, children }: { pending: boolean; children: string }) {
  const t = useTranslations("account");
  return (
    <Button type="submit" size="lg" disabled={pending} className="group mt-1 w-full">
      {pending ? t("working") : children}
      {pending ? null : (
        <ArrowRight
          className="size-4 transition-transform duration-300 ease-refined group-hover:translate-x-1"
          aria-hidden="true"
        />
      )}
    </Button>
  );
}

/**
 * Sign in and sign up. The phone field they share lives in
 * `components/features/phone-field.tsx` — checkout uses the same one. Moving
 * between the two is the tab control above the form (`AuthTabs`).
 */
export function SignInForm() {
  const t = useTranslations("account");
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        const password = String(new FormData(e.currentTarget).get("password") ?? "");
        start(async () => {
          const result = await signIn(phone, password);
          if (result.ok) {
            // Signing in is a deliberate trip to the account, so that is where
            // it lands.
            router.push("/account");
            router.refresh();
          } else {
            setError(result.error);
          }
        });
      }}
      className="flex flex-col gap-5"
    >
      <PhoneField value={phone} onChange={setPhone} autoFocus />

      <PasswordField autoComplete="current-password" />

      {error ? <FormError>{error}</FormError> : null}

      <SubmitButton pending={pending}>{t("signIn")}</SubmitButton>

      <p className="text-center text-sm text-text-secondary">
        {t("noAccount")}{" "}
        <Link
          href="/signup"
          className="font-semibold text-[var(--shop-green)] underline-offset-4 hover:underline"
        >
          {t("signUp")}
        </Link>
      </p>
    </form>
  );
}

export function SignUpForm() {
  const t = useTranslations("account");
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        const data = new FormData(e.currentTarget);
        const password = String(data.get("password") ?? "");
        const fullName = String(data.get("fullName") ?? "");

        start(async () => {
          const result = await signUp(phone, password, fullName);
          if (!result.ok) {
            setError(result.error);
            return;
          }

          // Not the account page. A brand-new account has no orders in it, so
          // landing there means the first thing a customer sees after signing
          // up is an empty list and a note about SMS. Send them to the plants
          // instead and confirm the account in a toast — the account page is
          // one tap away in the header whenever they want it.
          toast.success(t("welcome", { name: fullName.trim().split(" ")[0] }));
          router.push("/plants");
          router.refresh();
        });
      }}
      className="flex flex-col gap-5"
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="fullName">{t("fullName")}</Label>
        <Input id="fullName" name="fullName" autoComplete="name" required autoFocus />
        <p className="text-xs text-text-tertiary">{t("fullNameHint")}</p>
      </div>

      <PhoneField value={phone} onChange={setPhone} />

      <PasswordField autoComplete="new-password" minLength={8} hint={t("passwordHint")} />

      {error ? <FormError>{error}</FormError> : null}

      <SubmitButton pending={pending}>{t("signUp")}</SubmitButton>

      <p className="text-center text-sm text-text-secondary">
        {t("haveAccount")}{" "}
        <Link
          href="/login"
          className="font-semibold text-[var(--shop-green)] underline-offset-4 hover:underline"
        >
          {t("signIn")}
        </Link>
      </p>
    </form>
  );
}

export function SignOutButton({ className }: { className?: string }) {
  const t = useTranslations("account");
  const router = useRouter();
  const [pending, start] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          await signOut();
          router.push("/");
          router.refresh();
        })
      }
      className={className}
    >
      {pending ? t("working") : t("signOut")}
    </button>
  );
}

export function ProfileForm({ fullName }: { fullName: string }) {
  const t = useTranslations("account");
  const router = useRouter();
  const [name, setName] = useState(fullName);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        start(async () => {
          const result = await updateProfile(name);
          if (result.ok) {
            setSaved(true);
            router.refresh();
            window.setTimeout(() => setSaved(false), 2000);
          } else {
            setError(result.error);
          }
        });
      }}
      className="flex flex-col gap-4"
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="profileName">{t("fullName")}</Label>
        <Input
          id="profileName"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
      </div>

      {error ? <FormError>{error}</FormError> : null}

      <Button type="submit" disabled={pending || name === fullName} className="w-full">
        {pending ? t("working") : saved ? t("saved") : t("saveProfile")}
      </Button>
    </form>
  );
}
