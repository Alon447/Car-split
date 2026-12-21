import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { Modal, ModalBody, ModalFooter, ModalHeader } from "@/components/base/modal/modal";
import { Switch } from "@/components/base/switch/switch";
import { ColorSwatches } from "@/components/app/ColorSwatches";
import { PhotoButtons, usePhotoDraft } from "@/components/app/PhotoPicker";
import { UserAvatar } from "@/components/app/UserAvatar";
import { useGroup, useMe } from "@/features/groups/CurrentGroup";
import type { Profile } from "@/lib/supabase";
import { EmojiPicker } from "@/components/app/EmojiPicker";
import { PERSON_EMOJIS } from "@/lib/emoji";
import { useSaveMyPhoto, useSaveProfile, useUpdateMember } from "./queries";

interface MemberDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  member?: Profile;
}

/**
 * Edit a person in the current group.
 * Yourself: your photo and name (the same in every group) and your color here.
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
  const saveProfile = useSaveProfile();
  const update = useUpdateMember();
  const savePhoto = useSaveMyPhoto();
  const isMe = member.id === me.id;
  const canSetRole = me.role === "admin" && !isMe;
  const canSetPhoto = isMe; // a photo is personal: nobody else changes it, admins included
  const [name, setName] = useState(member.name);
  const [color, setColor] = useState(member.color);
  const [admin, setAdmin] = useState(member.role === "admin");
  const [touched, setTouched] = useState(false);
  const [photo, setPhoto] = usePhotoDraft();
  const [emoji, setEmoji] = useState(member.emoji);
  const hasPhoto = photo ? !!photo.file : !!member.avatarPath;
  const pending = saveProfile.isPending || update.isPending || savePhoto.isPending;

  // The last thing picked is what shows: a new photo clears the emoji and vice versa.
  const pickPhoto = (file: File | null) => {
    setPhoto(file);
    if (file) setEmoji(null);
  };
  const pickEmoji = (next: string | null) => {
    setEmoji(next);
    if (next && hasPhoto) setPhoto(null);
  };

  const submit = async () => {
    setTouched(true);
    if (isMe && name.trim() === "") return;
    try {
      if (isMe && (name.trim() !== member.name || emoji !== member.emoji)) {
        await saveProfile.mutateAsync({ id: member.id, name, emoji });
      }
      if (canSetPhoto && photo) await savePhoto.mutateAsync({ id: member.id, file: photo.file, oldPath: member.avatarPath });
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
        <div className="flex flex-col items-center gap-3">
          <UserAvatar
            name={(isMe ? name : member.name) || "?"}
            color={color}
            photo={photo ? null : member.avatarPath}
            src={photo?.url}
            emoji={emoji}
            size="xl"
          />
          {canSetPhoto ? <PhotoButtons hasPhoto={hasPhoto} onChange={pickPhoto} isDisabled={pending} /> : null}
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
        {isMe ? (
          <EmojiPicker
            label={t("photo.emoji")}
            emojis={PERSON_EMOJIS}
            value={emoji}
            onChange={pickEmoji}
            initials={Array.from(name.trim())[0]?.toUpperCase() ?? ""}
            isDisabled={pending}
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
