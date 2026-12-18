import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { Modal, ModalBody, ModalFooter, ModalHeader } from "@/components/base/modal/modal";
import { Switch } from "@/components/base/switch/switch";
import { ColorSwatches } from "@/components/app/ColorSwatches";
import { UserAvatar } from "@/components/app/UserAvatar";
import { useGroup, useMe } from "@/features/groups/CurrentGroup";
import type { Profile } from "@/lib/supabase";
import { useSaveName, useUpdateMember } from "./queries";

interface MemberDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  member?: Profile;
}

/**
 * Edit a person in the current group.
 * Yourself: your name (the same in every group) and your color here.
 * Admins, for someone else: their color here and whether they're an admin.
 */
export function MemberDialog({ isOpen, onOpenChange, member }: MemberDialogProps) {
  return (
    <Modal isOpen={isOpen} onOpenChange={onOpenChange} size="sm">
      {/* Remount the form on every open so it starts from the member's values. */}
      {isOpen && member ? <MemberForm member={member} onDone={() => onOpenChange(false)} /> : null}
    </Modal>
  );
}

function MemberForm({ member, onDone }: { member: Profile; onDone: () => void }) {
  const { t } = useTranslation();
  const me = useMe();
  const { group } = useGroup();
  const saveName = useSaveName();
  const update = useUpdateMember();
  const isMe = member.id === me.id;
  const canSetRole = me.role === "admin" && !isMe;
  const [name, setName] = useState(member.name);
  const [color, setColor] = useState(member.color);
  const [admin, setAdmin] = useState(member.role === "admin");
  const [touched, setTouched] = useState(false);
  const pending = saveName.isPending || update.isPending;

  const submit = async () => {
    setTouched(true);
    if (isMe && name.trim() === "") return;
    try {
      if (isMe && name.trim() !== member.name) await saveName.mutateAsync({ id: member.id, name });
      const role = canSetRole ? (admin ? "admin" : "member") : member.role;
      if (color !== member.color || role !== member.role) {
        await update.mutateAsync({ groupId: group.id, profileId: member.id, color, role });
      }
      onDone();
    } catch {
      // showError already told the user.
    }
  };

  return (
    <form
      className="contents"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <ModalHeader title={isMe ? t("settings.editMe") : member.name} closeLabel={t("common.close")} />
      <ModalBody className="flex flex-col gap-4">
        <div className="flex justify-center">
          <UserAvatar name={(isMe ? name : member.name) || "?"} color={color} size="xl" />
        </div>
        {isMe ? (
          <Input
            label={t("common.name")}
            value={name}
            onChange={setName}
            maxLength={40}
            autoFocus
            isInvalid={touched && name.trim() === ""}
            errorMessage={t("settings.nameRequired")}
          />
        ) : null}
        <ColorSwatches label={t("group.colorHere", { group: group.name })} value={color} onChange={setColor} />
        {canSetRole ? (
          <Switch isSelected={admin} onChange={setAdmin} className="tap">
            {t("group.makeAdmin")}
          </Switch>
        ) : null}
      </ModalBody>
      <ModalFooter>
        <Button className="tap" variant="secondary" onClick={onDone}>
          {t("common.cancel")}
        </Button>
        <Button className="tap" type="submit" disabled={pending}>
          {t("common.save")}
        </Button>
      </ModalFooter>
    </form>
  );
}
