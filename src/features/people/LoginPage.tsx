import { useState } from "react";
import { Navigate } from "react-router";
import { useTranslation } from "react-i18next";
import { RiErrorWarningLine } from "@remixicon/react";
import { Button } from "@/components/base/buttons/button";
import { SocialButton } from "@/components/base/social-button/social-button";
import { LanguageSwitch } from "@/components/app/LanguageSwitch";
import { FullScreenSpinner } from "@/app/layout/AppShell";
import { supabase } from "@/lib/supabase";
import { useCurrentUser } from "./CurrentUser";
import { DevSignIn } from "./DevSignIn";

/**
 * Sign in with Google. Supabase sends the user back here; if the Google account's
 * email isn't a family member, the database refuses it and Supabase adds an
 * `error_description` to the URL, which we explain in plain words.
 */
export function LoginPage() {
  const { t } = useTranslation();
  const { session, me, isLoading } = useCurrentUser();
  const [pending, setPending] = useState(false);
  const [failed] = useState(() => {
    const params = new URLSearchParams(window.location.search + "&" + window.location.hash.slice(1));
    return params.has("error") || params.has("error_description");
  });

  if (isLoading) return <FullScreenSpinner />;
  if (session && me) return <Navigate to="/" replace />;

  const signIn = async () => {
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
        <p role="alert" className="mt-6 flex max-w-sm gap-2 rounded-2xl bg-status-rose-background p-3 text-body-regular text-status-rose-text">
          <RiErrorWarningLine className="size-5 shrink-0" aria-hidden />
          {t("login.notFamily")}
        </p>
      ) : null}

      <div className="mt-8 w-full max-w-sm">
        <SocialButton brand="google" appearance="white" fullWidth disabled={pending} onClick={signIn} className="tap">
          {t("login.google")}
        </SocialButton>
      </div>
      {import.meta.env.DEV ? <DevSignIn /> : null}
    </AuthLayout>
  );
}

/** Signed in with Google, but the email isn't (or is no longer) a family member. */
export function NotFamilyPage() {
  const { t } = useTranslation();
  const { session, signOut } = useCurrentUser();
  return (
    <AuthLayout>
      <h1 className="mt-6 text-title-2-semibold text-text-primary">{t("login.notFamilyTitle")}</h1>
      <p className="mt-2 max-w-sm text-center text-body-regular text-text-secondary">
        {t("login.notFamilyText", { email: session?.user.email ?? "" })}
      </p>
      <Button variant="secondary" className="tap mt-8 w-full max-w-sm" onClick={() => void signOut()}>
        {t("login.otherAccount")}
      </Button>
    </AuthLayout>
  );
}

function AuthLayout({ children }: { children: React.ReactNode }) {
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
