import { useState } from "react";
import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { RiAddLine } from "@remixicon/react";
import { Button } from "@/components/base/buttons/button";
import { LanguageSwitch } from "@/components/app/LanguageSwitch";
import { UserAvatar } from "@/components/app/UserAvatar";
import { FullScreenSpinner } from "@/app/layout/AppShell";
import { useCurrentUser } from "./CurrentUser";
import { MemberDialog } from "./MemberDialog";
import { useProfiles } from "./queries";

/** "Who are you?" — the stand-in for login until Google sign-in. */
export function WelcomePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { setMe } = useCurrentUser();
  const { data: profiles, isLoading } = useProfiles();
  const [adding, setAdding] = useState(false);

  if (isLoading) return <FullScreenSpinner />;

  const pick = (id: string) => {
    setMe(id);
    navigate("/", { replace: true });
  };

  return (
    <div className="flex min-h-dvh flex-col items-center bg-background-secondary-default px-4 py-10">
      <div className="flex w-full max-w-md justify-end">
        <LanguageSwitch />
      </div>
      <img src="/icon.svg" alt="" className="mt-6 size-16" />
      <h1 className="mt-6 text-title-1-semibold text-text-primary">{t("welcome.title")}</h1>
      <p className="mt-1 text-center text-body-regular text-text-secondary">
        {profiles?.length ? t("welcome.subtitle") : t("welcome.empty")}
      </p>

      <ul className="mt-8 grid w-full max-w-md grid-cols-2 gap-3 sm:grid-cols-3">
        {profiles?.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => pick(p.id)}
              className="tap flex w-full flex-col items-center gap-3 rounded-3xl border border-border-button-default bg-background-primary-default p-5 shadow-card outline-none transition-colors hover:border-border-button-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            >
              <UserAvatar name={p.name} color={p.color} size="xl" />
              <span className="w-full truncate text-headline-medium text-text-primary">{p.name}</span>
            </button>
          </li>
        ))}
      </ul>

      <Button variant="secondary" leadingIcon={RiAddLine} className="tap mt-6" onClick={() => setAdding(true)}>
        {t("welcome.addFirst")}
      </Button>
      <MemberDialog isOpen={adding} onOpenChange={setAdding} onSaved={(m) => pick(m.id)} />
    </div>
  );
}
