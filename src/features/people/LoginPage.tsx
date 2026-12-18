import { useState, type ReactNode } from "react";
import { Navigate } from "react-router";
import { useTranslation } from "react-i18next";
import { RiErrorWarningLine } from "@remixicon/react";
import { SocialButton } from "@/components/base/social-button/social-button";
import { LanguageSwitch } from "@/components/app/LanguageSwitch";
import { FullScreenSpinner } from "@/app/layout/FullScreenSpinner";
import { pathAfterSignIn } from "@/features/groups/pendingJoin";
import { supabase } from "@/lib/supabase";
import { useCurrentUser } from "./CurrentUser";
import { DevSignIn } from "./DevSignIn";
import { EmailCodeForm } from "./EmailCodeForm";

/**
 * Sign in with Google or with a code sent by email. Anyone can sign in; what they see
 * depends on the groups they're in. Google sends the user back here; a failed attempt
 * comes back with `error` in the URL.
 */
export function LoginPage() {
  const { t } = useTranslation();
  const { session, profile, isLoading } = useCurrentUser();
  const [pending, setPending] = useState(false);
  const [failed] = useState(() => {
    const params = new URLSearchParams(window.location.search + "&" + window.location.hash.slice(1));
    return params.has("error") || params.has("error_description");
  });

  if (isLoading) return <FullScreenSpinner />;
  if (session && profile) return <Navigate to={pathAfterSignIn()} replace />;

  const signInWithGoogle = async () => {
    setPending(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/login` },
    });
    if (error) setPending(false);
  };

  return (
    <AuthLayout>
      <h1 className="mt-6 text-title-1-semibold text-text-primary">{t("app.name")}</h1>
      <p className="mt-1 text-center text-body-regular text-text-secondary">{t("login.subtitle")}</p>

      {failed ? (
        <p role="alert" className="mt-6 flex w-full max-w-sm gap-2 rounded-2xl bg-status-rose-background p-3 text-body-regular text-status-rose-text">
          <RiErrorWarningLine className="size-5 shrink-0" aria-hidden />
          {t("login.failed")}
        </p>
      ) : null}

      <div className="mt-8 flex w-full max-w-sm flex-col gap-5">
        <SocialButton brand="google" appearance="white" fullWidth disabled={pending} onClick={signInWithGoogle} className="tap">
          {t("login.google")}
        </SocialButton>
        <div className="flex items-center gap-3 text-body-2-regular text-text-tertiary" aria-hidden>
          <span className="h-px flex-1 bg-separator-border" />
          {t("login.or")}
          <span className="h-px flex-1 bg-separator-border" />
        </div>
        <EmailCodeForm />
      </div>
      {/* Only against the local database (`npm run dev:local`), never in builds or `npm run dev`. */}
      {import.meta.env.DEV && import.meta.env.MODE === "development" ? <DevSignIn /> : null}
    </AuthLayout>
  );
}

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col items-center bg-background-secondary-default px-4 py-10">
      <div className="flex w-full max-w-md justify-end">
        <LanguageSwitch />
      </div>
      <img src="/icon.svg" alt="" className="mt-10 size-16" />
      {children}
    </div>
  );
}
