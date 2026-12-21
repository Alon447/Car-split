import { useState } from "react";
import { useTranslation } from "react-i18next";
import { RiDeleteBinLine, RiEditLine } from "@remixicon/react";
import { Button } from "@/components/base/buttons/button";
import { AlertDialog } from "@/components/base/modal/modal";
import { Section } from "@/components/app/Section";
import { UserAvatar } from "@/components/app/UserAvatar";
import type { Profile } from "@/lib/supabase";
import { MemberDialog } from "@/features/people/MemberDialog";
import { useProfiles, useRemoveMember } from "@/features/people/queries";
import { useGroup, useMe } from "./CurrentGroup";

/** The group's people. You edit your own color; admins also change roles and remove people. */
export function MembersSection() {
  const { t } = useTranslation();
  const me = useMe();
  const { group } = useGroup();
  const { data: people = [] } = useProfiles();
  const remove = useRemoveMember();
  const [editing, setEditing] = useState<Profile | null>(null);
  const [removing, setRemoving] = useState<Profile | null>(null);
  const isAdmin = me.role === "admin";

  return (
    <Section title={t("group.members", { n: people.length })}>
      <ul className="-my-1 flex flex-col">
        {people.map((p) => {
          const isMe = p.id === me.id;
          return (
            <li key={p.id} className="flex items-center gap-3 py-1.5">
              <UserAvatar name={p.name} color={p.color} photo={p.avatarPath} emoji={p.emoji} size="lg" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-body-medium text-text-primary">
                  {p.name}
                  {isMe ? <span className="text-text-tertiary"> ({t("common.you")})</span> : null}
                </span>
                {p.role === "admin" ? <span className="text-body-2-regular text-text-tertiary">{t("group.admin")}</span> : null}
              </span>
              {isMe || isAdmin ? (
                <Button
                  className="tap"
                  variant="secondary"
                  size="small"
                  iconOnly
                  leadingIcon={RiEditLine}
                  aria-label={t("group.editMember", { name: p.name })}
                  onClick={() => setEditing(p)}
                />
              ) : null}
              {isAdmin && !isMe ? (
                <Button
                  className="tap"
                  variant="secondary"
                  size="small"
                  iconOnly
                  leadingIcon={RiDeleteBinLine}
                  aria-label={t("group.removeMember", { name: p.name })}
                  onClick={() => setRemoving(p)}
                />
              ) : null}
            </li>
          );
        })}
      </ul>
      <MemberDialog isOpen={editing !== null} onOpenChange={(o) => !o && setEditing(null)} member={editing ?? undefined} />
      <AlertDialog
        isOpen={removing !== null}
        onOpenChange={(o) => !o && setRemoving(null)}
        title={t("group.removeConfirm", { name: removing?.name ?? "" })}
        description={t("group.removeText", { name: removing?.name ?? "" })}
        confirmLabel={t("group.remove")}
        cancelLabel={t("common.cancel")}
        onConfirm={() => remove.mutateAsync({ groupId: group.id, profileId: removing!.id })}
      />
    </Section>
  );
}
