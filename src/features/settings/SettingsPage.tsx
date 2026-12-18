import { useState } from "react";
import { useTranslation } from "react-i18next";
import { RiLogoutBoxLine, RiSmartphoneLine } from "@remixicon/react";
import { Button } from "@/components/base/buttons/button";
import { ThemeToggle } from "@/components/application/theme/theme-toggle";
import { LanguageSwitch } from "@/components/app/LanguageSwitch";
import { PageHeader } from "@/components/app/PageHeader";
import { Section } from "@/components/app/Section";
import { UserAvatar } from "@/components/app/UserAvatar";
import { useCurrentUser, useMe } from "@/features/people/CurrentUser";
import { MemberDialog } from "@/features/people/MemberDialog";
import { CarsSection } from "./CarsSection";
import { MembersSection } from "./MembersSection";
import { NotificationsSection } from "./NotificationsSection";

export function SettingsPage() {
  const { t } = useTranslation();
  const me = useMe();
  const { session, signOut } = useCurrentUser();
  const [editingMe, setEditingMe] = useState(false);

  return (
    <>
      <PageHeader title={t("settings.title")} />
      {/* Forms and lists keep a readable width on desktop. */}
      <div className="flex max-w-3xl flex-col gap-6">
        <Section title={t("settings.me")}>
          <div className="flex items-center gap-3">
            <UserAvatar name={me.name} color={me.color} size="xl" />
            <span className="min-w-0 flex-1 truncate text-title-3-semibold text-text-primary">{me.name}</span>
            <Button className="tap" variant="secondary" size="small" onClick={() => setEditingMe(true)}>
              {t("common.edit")}
            </Button>
          </div>
          {session?.user.email ? (
            <p className="mt-2 text-body-2-regular text-text-tertiary">
              {t("settings.signedInAs")} <bdi dir="ltr">{session.user.email}</bdi>
            </p>
          ) : null}
          <Button variant="secondary" leadingIcon={RiLogoutBoxLine} className="tap mt-4 w-full" onClick={() => void signOut()}>
            {t("settings.signOut")}
          </Button>
          <MemberDialog isOpen={editingMe} onOpenChange={setEditingMe} member={me} />
        </Section>

        <Section title={t("settings.language")}>
          <LanguageSwitch />
        </Section>

        <Section title={t("settings.theme")}>
          <ThemeToggle className="-m-2 w-[calc(100%+1rem)]" />
        </Section>

        <NotificationsSection />

        <MembersSection />
        <CarsSection />

        <Section title={t("settings.install")}>
          <p className="flex gap-2 text-body-regular text-text-secondary">
            <RiSmartphoneLine className="size-5 shrink-0 text-foreground-icon-secondary" aria-hidden />
            {t("settings.installText")}
          </p>
        </Section>

      </div>
    </>
  );
}
