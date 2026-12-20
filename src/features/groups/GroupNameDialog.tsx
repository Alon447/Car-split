import { useState } from "react";
import { useTranslation } from "react-i18next";
import { GroupAvatar } from "@/components/app/GroupAvatar";
import { PhotoButtons, usePhotoDraft } from "@/components/app/PhotoPicker";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { Modal, ModalBody, ModalFooter, ModalHeader } from "@/components/base/modal/modal";
import { toast } from "@/lib/toast";
import { useCreateGroup, useSaveGroup } from "./queries";

interface GroupNameDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  /** Edit this group (name and photo); without it, create a new one. */
  group?: { id: string; name: string; avatarPath: string | null };
  onCreated?: (groupId: string) => void;
}

export function GroupNameDialog({ isOpen, onOpenChange, group, onCreated }: GroupNameDialogProps) {
  return (
    <Modal isOpen={isOpen} onOpenChange={onOpenChange} size="sm">
      {isOpen ? <GroupNameForm group={group} onCreated={onCreated} onDone={() => onOpenChange(false)} /> : null}
    </Modal>
  );
}

function GroupNameForm({ group, onCreated, onDone }: Omit<GroupNameDialogProps, "isOpen" | "onOpenChange"> & { onDone: () => void }) {
  const { t } = useTranslation();
  const create = useCreateGroup();
  const save = useSaveGroup();
  const [name, setName] = useState(group?.name ?? "");
  const [touched, setTouched] = useState(false);
  const [photo, setPhoto] = usePhotoDraft();
  const pending = create.isPending || save.isPending;

  const submit = () => {
    setTouched(true);
    if (name.trim() === "") return;
    if (group) {
      return save.mutate({ id: group.id, name, photo: photo?.file, oldPhotoPath: group.avatarPath }, { onSuccess: onDone });
    }
    create.mutate(name, {
      onSuccess: (id) => {
        toast.success(t("groups.created"));
        onCreated?.(id);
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
      <ModalHeader title={group ? t("groups.edit") : t("groups.new")} closeLabel={t("common.close")} />
      <ModalBody className="flex flex-col gap-4">
        {group ? (
          <div className="flex flex-col items-center gap-3">
            <GroupAvatar photo={photo ? null : group.avatarPath} src={photo?.url} size="lg" />
            <PhotoButtons hasPhoto={photo ? !!photo.file : !!group.avatarPath} onChange={setPhoto} isDisabled={pending} />
          </div>
        ) : null}
        <Input
          label={t("groups.name")}
          placeholder={t("groups.namePlaceholder")}
          value={name}
          onChange={setName}
          maxLength={40}
          autoFocus
          isInvalid={touched && name.trim() === ""}
          errorMessage={t("settings.nameRequired")}
        />
      </ModalBody>
      <ModalFooter>
        <Button className="tap" variant="secondary" onClick={onDone}>
          {t("common.cancel")}
        </Button>
        <Button className="tap" type="submit" disabled={pending}>
          {group ? t("common.save") : t("groups.create")}
        </Button>
      </ModalFooter>
    </form>
  );
}
