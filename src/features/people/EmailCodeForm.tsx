import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { showError } from "@/lib/query";
import { supabase } from "@/lib/supabase";

const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());
const CODE_LENGTH = 6;

/**
 * Sign in with a 6-digit code sent by email (Supabase OTP). New emails get an account.
 * Step 1: email â†’ "Send code". Step 2: code â†’ "Sign in".
 */
export function EmailCodeForm() {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [touched, setTouched] = useState(false);
  const [wrongCode, setWrongCode] = useState(false);
  const [pending, setPending] = useState(false);

  const send = async () => {
    setTouched(true);
    if (!isEmail(email)) return;
    setPending(true);
    const address = email.trim().toLowerCase();
    const { error } = await supabase.auth.signInWithOtp({
      email: address,
      options: { shouldCreateUser: true, emailRedirectTo: `${window.location.origin}/login` },
    });
    setPending(false);
    if (error) return showError(error);
    setSentTo(address);
    setCode("");
    setWrongCode(false);
  };

  const verify = async () => {
    if (!sentTo || code.length !== CODE_LENGTH) return;
    setPending(true);
    const { error } = await supabase.auth.verifyOtp({ email: sentTo, token: code, type: "email" });
    setPending(false);
    // On success the session listener takes over and the login page moves on.
    if (error) setWrongCode(true);
  };

  if (!sentTo) {
    return (
      <form
        className="flex flex-col gap-3"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        <Input
          label={t("login.email")}
          type="email"
          autoComplete="email"
          value={email}
          onChange={setEmail}
          maxLength={120}
          isInvalid={touched && !isEmail(email)}
          errorMessage={t("login.emailInvalid")}
        />
        <Button type="submit" variant="secondary" className="tap w-full" disabled={pending}>
          {t("login.sendCode")}
        </Button>
      </form>
    );
  }

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        void verify();
      }}
    >
      <p className="text-body-regular text-text-secondary">
        {t("login.codeSent")}
        <bdi dir="ltr" className="block break-all text-body-medium text-text-primary">
          {sentTo}
        </bdi>
      </p>
      <Input
        label={t("login.code")}
        inputMode="numeric"
        autoComplete="one-time-code"
        inputDir="ltr"
        autoFocus
        value={code}
        onChange={(v) => {
          setCode(v.replace(/\D/g, "").slice(0, CODE_LENGTH));
          setWrongCode(false);
        }}
        isInvalid={wrongCode}
        errorMessage={t("login.codeWrong")}
      />
      <Button type="submit" className="tap w-full" disabled={pending || code.length !== CODE_LENGTH}>
        {t("login.signIn")}
      </Button>
      <div className="flex flex-wrap justify-center gap-2">
        <Button variant="ghost" size="small" className="tap" onClick={() => setSentTo(null)}>
          {t("login.otherEmail")}
        </Button>
        <Button variant="ghost" size="small" className="tap" disabled={pending} onClick={() => void send()}>
          {t("login.resend")}
        </Button>
      </div>
    </form>
  );
}
