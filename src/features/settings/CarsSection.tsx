import { useState } from "react";
import { useTranslation } from "react-i18next";
import { RiAddLine, RiDeleteBinLine, RiEditLine } from "@remixicon/react";
import { Button } from "@/components/base/buttons/button";
import { AlertDialog } from "@/components/base/modal/modal";
import { CarIcon } from "@/components/app/CarIcon";
import { Section } from "@/components/app/Section";
import type { Car } from "@/lib/supabase";
import { CarDialog } from "@/features/cars/CarDialog";
import { useArchiveCar, useCars } from "@/features/cars/queries";

export function CarsSection() {
  const { t } = useTranslation();
  const { data: cars = [] } = useCars();
  const archive = useArchiveCar();
  const [editing, setEditing] = useState<Car | "new" | null>(null);
  const [removing, setRemoving] = useState<Car | null>(null);

  return (
    <Section
      title={t("settings.cars")}
      action={
        <Button className="tap" variant="secondary" size="small" leadingIcon={RiAddLine} onClick={() => setEditing("new")}>
          {t("common.add")}
        </Button>
      }
    >
      <ul className="-my-1 flex flex-col">
        {cars.map((car) => (
          <li key={car.id} className="flex items-center gap-3 py-1.5">
            <CarIcon color={car.color} />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-body-medium text-text-primary">{car.name}</span>
              {car.plate ? <bdi dir="ltr" className="truncate text-caption-1-regular text-text-tertiary">{car.plate}</bdi> : null}
            </span>
            <Button className="tap" variant="secondary" size="small" iconOnly leadingIcon={RiEditLine} aria-label={t("settings.editCar")} onClick={() => setEditing(car)} />
            <Button className="tap" variant="secondary" size="small" iconOnly leadingIcon={RiDeleteBinLine} aria-label={t("settings.archiveCar")} onClick={() => setRemoving(car)} />
          </li>
        ))}
      </ul>
      <CarDialog isOpen={editing !== null} onOpenChange={(o) => !o && setEditing(null)} car={editing === "new" ? undefined : (editing ?? undefined)} />
      <AlertDialog
        isOpen={removing !== null}
        onOpenChange={(o) => !o && setRemoving(null)}
        title={t("settings.archiveCarConfirm", { name: removing?.name ?? "" })}
        description={t("settings.archiveCarText")}
        confirmLabel={t("settings.archiveCar")}
        cancelLabel={t("common.cancel")}
        onConfirm={() => archive.mutateAsync(removing!.id)}
      />
    </Section>
  );
}
