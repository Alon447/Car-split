import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { Modal, ModalBody, ModalFooter, ModalHeader } from "@/components/base/modal/modal";
import { toast } from "@/lib/toast";
import { useCreateGroup, useRenameGroup } from "./queries";

interface GroupNameDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  /** Rename this group; without it, create a new one. */
  group?: { id: string; name: string };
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
  const rename = useRenameGroup();
  const [name, setName] = useState(group?.name ?? "");
  const [touched, setTouched] = useState(false);

  const submit = () => {
    setTouched(true);
    if (name.trim() === "") return;
    if (group) return rename.mutate({ id: group.id, name }, { onSuccess: onDone });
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
      <ModalHeader title={group ? t("groups.rename") : t("groups.new")} closeLabel={t("common.close")} />
      <ModalBody>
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
        <Button className="tap" type="submit" disabled={create.isPending || rename.isPending}>
          {group ? t("common.save") : t("groups.create")}
        </Button>
      </ModalFooter>
    </form>
  );
}
