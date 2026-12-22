import { lazy, Suspense, useState } from "react";
import { useTranslation } from "react-i18next";
import { RiAddLine } from "@remixicon/react";
import { Button } from "@/components/base/buttons/button";
import { Card } from "@/components/app/Section";
import { loadChunk } from "@/lib/staleChunks";

const CarDialog = lazy(() =>
  loadChunk(() => import("@/features/cars/CarDialog")).then((m) => ({ default: m.CarDialog })),
);

/** A new group: admins add the first car right here; members are told who can. */
export function NoCars({ isAdmin }: { isAdmin: boolean }) {
  const { t } = useTranslation();
  const [adding, setAdding] = useState(false);
  return (
    <Card className="flex flex-col items-center gap-3 text-center text-body-regular text-text-secondary">
      {isAdmin ? t("now.noCars") : t("now.noCarsMember")}
      {isAdmin ? (
        <Button className="tap" variant="secondary" leadingIcon={RiAddLine} onClick={() => setAdding(true)}>
          {t("now.addCar")}
        </Button>
      ) : null}
      {adding ? (
        <Suspense fallback={null}>
          <CarDialog isOpen onOpenChange={setAdding} />
        </Suspense>
      ) : null}
    </Card>
  );
}
