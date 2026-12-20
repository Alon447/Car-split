import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CarAvatar } from "@/components/app/CarAvatar";
import { PhotoButtons, usePhotoDraft } from "@/components/app/PhotoPicker";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { Modal, ModalBody, ModalFooter, ModalHeader } from "@/components/base/modal/modal";
import type { Car } from "@/lib/supabase";
import { useSaveCar } from "./queries";

interface CarDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  /** Edit this car, or add a new one when omitted. */
  car?: Car;
}

export function CarDialog({ isOpen, onOpenChange, car }: CarDialogProps) {
  return (
    <Modal isOpen={isOpen} onOpenChange={onOpenChange} size="sm">
      {isOpen ? <CarForm car={car} onDone={() => onOpenChange(false)} /> : null}
    </Modal>
  );
}

function CarForm({ car, onDone }: { car?: Car; onDone: () => void }) {
  const { t } = useTranslation();
  const save = useSaveCar();
  const [name, setName] = useState(car?.name ?? "");
  const [touched, setTouched] = useState(false);
  const [photo, setPhoto] = usePhotoDraft();
  const currentPhoto = car?.avatar_path ?? null;

  const submit = () => {
    setTouched(true);
    if (name.trim() === "") return;
    save.mutate({ id: car?.id, name, photo: photo?.file, oldPhotoPath: currentPhoto }, { onSuccess: onDone });
  };

  return (
    <form
      className="contents"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <ModalHeader title={car ? t("settings.editCar") : t("settings.addCar")} closeLabel={t("common.close")} />
      <ModalBody className="flex flex-col gap-4">
        <div className="flex flex-col items-center gap-3">
          <CarAvatar name={name || "?"} photo={photo ? null : currentPhoto} src={photo?.url} size="lg" />
          <PhotoButtons hasPhoto={photo ? !!photo.file : !!currentPhoto} onChange={setPhoto} isDisabled={save.isPending} />
        </div>
        <Input
          label={t("settings.carName")}
          placeholder={t("settings.carNamePlaceholder")}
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
        <Button className="tap" type="submit" disabled={save.isPending}>
          {t("common.save")}
        </Button>
      </ModalFooter>
    </form>
  );
}
