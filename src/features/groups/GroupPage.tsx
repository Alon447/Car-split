import { useState } from "react";
import { useTranslation } from "react-i18next";
import { RiDeleteBinLine, RiEditLine, RiLogoutBoxRLine } from "@remixicon/react";
import { Button } from "@/components/base/buttons/button";
import { AlertDialog } from "@/components/base/modal/modal";
import { Page } from "@/components/app/Page";
import { PageHeader } from "@/components/app/PageHeader";
import { Section } from "@/components/app/Section";
import { useRemoveMember } from "@/features/people/queries";
import { CarsSection } from "./CarsSection";
import { useGroup, useMe } from "./CurrentGroup";
import { GroupNameDialog } from "./GroupNameDialog";
import { GroupSwitcher } from "./GroupSwitcher";
import { InviteSection } from "./InviteSection";
import { MembersSection } from "./MembersSection";
import { useDeleteGroup } from "./queries";

/** The current group: invite link (admins), people, cars, leave or delete. */
export function GroupPage() {
  const { t } = useTranslation();
  const me = useMe();
  const { group } = useGroup();
  const isAdmin = me.role === "admin";
  const leave = useRemoveMember();
  const remove = useDeleteGroup();
  const [dialog, setDialog] = useState<"rename" | "leave" | "delete" | null>(null);
  const close = (open: boolean) => !open && setDialog(null);

  return (
    <Page>
      <PageHeader
        title={t("group.title")}
        // Desktop shows the switcher in the sidebar.
        subtitle={<GroupSwitcher className="lg:hidden" />}
        actions={
          isAdmin ? (
            <Button className="tap" variant="secondary" size="small" leadingIcon={RiEditLine} onClick={() => setDialog("rename")}>
              {t("groups.rename")}
            </Button>
          ) : undefined
        }
      />

      <div className="flex flex-col gap-6">
        {isAdmin ? <InviteSection /> : <p className="px-1 text-body-regular text-text-secondary">{t("group.askAdmin")}</p>}
        <MembersSection />
        <CarsSection />

        <Section title={t("group.leaveOrDelete")}>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="secondary" leadingIcon={RiLogoutBoxRLine} className="tap" onClick={() => setDialog("leave")}>
              {t("group.leave")}
            </Button>
            {isAdmin ? (
              <Button variant="danger" leadingIcon={RiDeleteBinLine} className="tap" onClick={() => setDialog("delete")}>
                {t("group.delete")}
              </Button>
            ) : null}
          </div>
        </Section>
      </div>

      <GroupNameDialog isOpen={dialog === "rename"} onOpenChange={close} group={group} />
      <AlertDialog
        isOpen={dialog === "leave"}
        onOpenChange={close}
        title={t("group.leaveConfirm", { group: group.name })}
        description={t("group.leaveText")}
        confirmLabel={t("group.leave")}
        cancelLabel={t("common.cancel")}
        onConfirm={() => leave.mutateAsync({ groupId: group.id, profileId: me.id })}
      />
      <AlertDialog
        isOpen={dialog === "delete"}
        onOpenChange={close}
        title={t("group.deleteConfirm", { group: group.name })}
        description={t("group.deleteText")}
        confirmLabel={t("group.delete")}
        cancelLabel={t("common.cancel")}
        onConfirm={() => remove.mutateAsync(group.id)}
      />
    </Page>
  );
}
