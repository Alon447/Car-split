import { useState } from "react";
import { useTranslation } from "react-i18next";
import { RiFileCopyLine, RiLinkM, RiRefreshLine, RiShareLine } from "@remixicon/react";
import { Button } from "@/components/base/buttons/button";
import { AlertDialog } from "@/components/base/modal/modal";
import { Section } from "@/components/app/Section";
import { useLang } from "@/i18n/useLang";
import { formatDay } from "@/lib/time";
import { toast } from "@/lib/toast";
import { useGroup } from "./CurrentGroup";
import { inviteUrl, useCreateInvite, useInvite } from "./queries";

/**
 * Admins: the group's invite link. Share (the phone's share sheet, e.g. WhatsApp) or copy it.
 * It works for 7 days; "New link" makes a fresh one and the old one stops working.
 */
export function InviteSection() {
  const { t } = useTranslation();
  const { locale, dayLabels } = useLang();
  const { group } = useGroup();
  const { data: invite, isLoading } = useInvite(group.id, true);
  const create = useCreateInvite();
  const [confirmReset, setConfirmReset] = useState(false);
  const url = invite ? inviteUrl(invite.token) : null;
  const canShare = typeof navigator.share === "function";

  const share = async () => {
    if (!url) return;
    try {
      await navigator.share({ title: t("app.name"), text: t("invite.shareText", { group: group.name }), url });
    } catch {
      // Closed the share sheet: nothing to do.
    }
  };
  const copy = async () => {
    if (!url) return;
    await navigator.clipboard.writeText(url);
    toast.success(t("invite.copied"));
  };

  return (
    <Section title={t("invite.title")}>
      <div className="flex flex-col gap-3">
        <p className="text-body-regular text-text-secondary">{t("invite.text")}</p>
        {isLoading ? null : url ? (
          <>
            <bdi dir="ltr" className="block truncate rounded-xl bg-background-secondary-default px-3 py-2 text-body-2-regular text-text-primary">
              {url}
            </bdi>
            <p className="text-body-2-regular text-text-tertiary">
              {t("invite.expires", { day: formatDay(new Date(invite!.expires_at), locale, dayLabels, new Date()) })}
            </p>
            <div className="flex flex-wrap gap-2">
              {canShare ? (
                <Button className="tap" leadingIcon={RiShareLine} onClick={() => void share()}>
                  {t("invite.share")}
                </Button>
              ) : null}
              <Button className="tap" variant={canShare ? "secondary" : "primary"} leadingIcon={RiFileCopyLine} onClick={() => void copy()}>
                {t("invite.copy")}
              </Button>
              <Button className="tap" variant="ghost" leadingIcon={RiRefreshLine} onClick={() => setConfirmReset(true)}>
                {t("invite.reset")}
              </Button>
            </div>
          </>
        ) : (
          <Button className="tap self-start" leadingIcon={RiLinkM} disabled={create.isPending} onClick={() => create.mutate(group.id)}>
            {t("invite.create")}
          </Button>
        )}
      </div>
      <AlertDialog
        isOpen={confirmReset}
        onOpenChange={setConfirmReset}
        title={t("invite.resetConfirm")}
        description={t("invite.resetText")}
        confirmLabel={t("invite.reset")}
        cancelLabel={t("common.cancel")}
        onConfirm={() => create.mutateAsync(group.id)}
      />
    </Section>
  );
}
