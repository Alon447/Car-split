import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { Modal, ModalBody, ModalFooter, ModalHeader } from "@/components/base/modal/modal";
import { ColorSwatches } from "@/components/app/ColorSwatches";
import { UserAvatar } from "@/components/app/UserAvatar";
import type { Profile } from "@/lib/supabase";
import { useSaveProfile } from "./queries";

interface MemberDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  /** Edit this member, or add a new one when omitted. */
  member?: Profile;
  onSaved?: (member: Profile) => void;
}

export function MemberDialog({ isOpen, onOpenChange, member, onSaved }: MemberDialogProps) {
  return (
    <Modal isOpen={isOpen} onOpenChange={onOpenChange} size="sm">
      {/* Remount the form on every open so it starts from the member's values. */}
      {isOpen ? <MemberForm member={member} onDone={() => onOpenChange(false)} onSaved={onSaved} /> : null}
    </Modal>
  );
}

function MemberForm({ member, onDone, onSaved }: { member?: Profile; onDone: () => void; onSaved?: (m: Profile) => void }) {
  const { t } = useTranslation();
  const save = useSaveProfile();
  const [name, setName] = useState(member?.name ?? "");
  const [color, setColor] = useState(member?.color ?? 1);
  const [touched, setTouched] = useState(false);
  const invalid = touched && name.trim() === "";

  const submit = () => {
    setTouched(true);
    if (name.trim() === "") return;
    save.mutate({ id: member?.id, name, color }, {
      onSuccess: (saved) => {
        onSaved?.(saved);
        onDone();
      },
    });
  };

  return (
    <form
      className="contents"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <ModalHeader title={member ? t("settings.editMember") : t("settings.addMember")} closeLabel={t("common.close")} />
      <ModalBody className="flex flex-col gap-4">
        <div className="flex justify-center">
          <UserAvatar name={name || "?"} color={color} size="xl" />
        </div>
        <Input
          label={t("common.name")}
          value={name}
          onChange={setName}
          maxLength={40}
          autoFocus
          isInvalid={invalid}
          errorMessage={t("settings.nameRequired")}
        />
        <ColorSwatches label={t("common.color")} value={color} onChange={setColor} />
      </ModalBody>
      <ModalFooter>
        <Button className="tap" variant="secondary" onClick={onDone}>
          {t("common.cancel")}
        </Button>
        <Button className="tap" type="submit" disabled={save.isPending}>
          {t("common.save")}
        </Button>
      </ModalFooter>
    </form>
  );
}
