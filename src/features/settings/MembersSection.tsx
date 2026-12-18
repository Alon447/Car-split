import { useState } from "react";
import { useTranslation } from "react-i18next";
import { RiAddLine, RiDeleteBinLine, RiEditLine } from "@remixicon/react";
import { Button } from "@/components/base/buttons/button";
import { AlertDialog } from "@/components/base/modal/modal";
import { Section } from "@/components/app/Section";
import { UserAvatar } from "@/components/app/UserAvatar";
import type { Profile } from "@/lib/supabase";
import { useMe } from "@/features/people/CurrentUser";
import { MemberDialog } from "@/features/people/MemberDialog";
import { useDeleteProfile, useProfiles } from "@/features/people/queries";

export function MembersSection() {
  const { t } = useTranslation();
  const me = useMe();
  const { data: profiles = [] } = useProfiles();
  const remove = useDeleteProfile();
  const [editing, setEditing] = useState<Profile | "new" | null>(null);
  const [deleting, setDeleting] = useState<Profile | null>(null);
  // Members see the family; only admins add, edit or remove (the database enforces it too).
  const isAdmin = me.role === "admin";

  return (
    <Section
      title={t("settings.members")}
      action={
        isAdmin ? (
          <Button className="tap" variant="secondary" size="small" leadingIcon={RiAddLine} onClick={() => setEditing("new")}>
            {t("common.add")}
          </Button>
        ) : undefined
      }
    >
      <ul className="-my-1 flex flex-col">
        {profiles.map((p) => (
          <li key={p.id} className="flex items-center gap-3 py-1.5">
            <UserAvatar name={p.name} color={p.color} size="lg" />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-body-medium text-text-primary">{p.name}</span>
              {/* Admins see whose Google account is connected; a missing email means they can't sign in yet. */}
              {isAdmin ? (
                <span className="truncate text-body-2-regular text-text-tertiary">
                  {p.email ? <bdi dir="ltr">{p.email}</bdi> : t("settings.noEmail")}
                  {p.email && !p.auth_user_id ? `, ${t("settings.notSignedIn")}` : ""}
                </span>
              ) : null}
            </span>
            {isAdmin ? (
              <>
                <Button className="tap" variant="secondary" size="small" iconOnly leadingIcon={RiEditLine} aria-label={t("settings.editMember")} onClick={() => setEditing(p)} />
                <Button
                  className="tap"
                  variant="secondary"
                  size="small"
                  iconOnly
                  leadingIcon={RiDeleteBinLine}
                  aria-label={t("settings.deleteMember")}
                  disabled={p.id === me.id}
                  onClick={() => setDeleting(p)}
                />
              </>
            ) : null}
          </li>
        ))}
      </ul>
      <MemberDialog
        isOpen={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
        member={editing === "new" ? undefined : (editing ?? undefined)}
      />
      <AlertDialog
        isOpen={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={t("settings.deleteMemberConfirm", { name: deleting?.name ?? "" })}
        description={t("settings.deleteMemberText", { name: deleting?.name ?? "" })}
        confirmLabel={t("settings.deleteMember")}
        cancelLabel={t("common.cancel")}
        onConfirm={() => remove.mutateAsync(deleting!.id)}
      />
    </Section>
  );
}
