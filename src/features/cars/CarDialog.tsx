import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CarAvatar, carInitials } from "@/components/app/CarAvatar";
import { ColorSwatches } from "@/components/app/ColorSwatches";
import { EmojiPicker } from "@/components/app/EmojiPicker";
import { PhotoButtons, usePhotoDraft } from "@/components/app/PhotoPicker";
import { CAR_EMOJIS } from "@/lib/emoji";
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
  const [emoji, setEmoji] = useState(car?.emoji ?? null);
  const [color, setColor] = useState(car?.emoji_color ?? 1);
  const currentPhoto = car?.avatar_path ?? null;
  const hasPhoto = photo ? !!photo.file : !!currentPhoto;

  // The last thing picked is what shows: a new photo clears the emoji and vice versa.
  const pickPhoto = (file: File | null) => {
    setPhoto(file);
    if (file) setEmoji(null);
  };
  const pickEmoji = (next: string | null) => {
    setEmoji(next);
    if (next && hasPhoto) setPhoto(null);
  };

  const submit = () => {
    setTouched(true);
    if (name.trim() === "") return;
    save.mutate(
      { id: car?.id, name, photo: photo?.file, oldPhotoPath: currentPhoto, emoji, emojiColor: color },
      { onSuccess: onDone },
    );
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
          <CarAvatar
            name={name || "?"}
            photo={photo ? null : currentPhoto}
            src={photo?.url}
            emoji={emoji}
            color={color}
            size="lg"
          />
          <PhotoButtons hasPhoto={hasPhoto} onChange={pickPhoto} isDisabled={save.isPending} />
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
        <EmojiPicker
          label={t("photo.emoji")}
          emojis={CAR_EMOJIS}
          value={emoji}
          onChange={pickEmoji}
          initials={carInitials(name)}
          isDisabled={save.isPending}
        />
        <ColorSwatches kind="car" label={t("photo.background")} value={color} onChange={setColor} />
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
