import { useState } from "react";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { RiArrowGoBackLine, RiKey2Line, RiTimeLine } from "@remixicon/react";
import { Button } from "@/components/base/buttons/button";
import { AlertDialog } from "@/components/base/modal/modal";
import { toast } from "@/components/base/toast/toast";
import { CarIcon } from "@/components/app/CarIcon";
import { UserAvatar } from "@/components/app/UserAvatar";
import { useLang } from "@/i18n/useLang";
import type { Car, Profile } from "@/lib/supabase";
import { formatDay, formatTime, ltr } from "@/lib/time";
import { endOf, startOf, type CarStatus } from "@/features/bookings/availability";
import { useReturnBooking } from "@/features/bookings/queries";
import { useSheet } from "@/features/bookings/sheets";
import { StatusChip } from "@/features/cars/StatusChip";
import { differenceInCalendarDays } from "date-fns";

interface CarCardProps {
  car: Car;
  status: CarStatus;
  people: Map<string, Profile>;
  meId: string;
  now: Date;
}

export function CarCard({ car, status, people, meId, now }: CarCardProps) {
  const { t } = useTranslation();
  const { locale, dayLabels } = useLang();
  const { open } = useSheet();
  const returnBooking = useReturnBooking();
  const [confirmReturn, setConfirmReturn] = useState(false);

  // "18:30" today, "Tomorrow 08:00" otherwise.
  const when = (date: Date) =>
    differenceInCalendarDays(date, now) === 0
      ? ltr(formatTime(date, locale))
      : `${formatDay(date, locale, dayLabels, now)} ${ltr(formatTime(date, locale))}`;

  const holder = status.kind === "in_use" ? people.get(status.current.user_id) : undefined;
  const mine = status.kind === "in_use" && status.current.user_id === meId;
  const nextPerson = status.kind !== "in_use" && status.next ? people.get(status.next.user_id) : undefined;

  let line: string;
  if (status.kind === "in_use") {
    line = t("status.usedBy", { name: mine ? t("common.you") : (holder?.name ?? "?"), time: when(endOf(status.current)) });
  } else if (status.next) {
    const name = status.next.user_id === meId ? t("common.you") : (nextPerson?.name ?? "?");
    line = t("status.freeUntilBy", { time: when(startOf(status.next)), name });
  } else {
    line = t("status.freeAllDay");
  }

  return (
    <article className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-4 shadow-card">
      <div className="flex items-center gap-3">
        <CarIcon color={car.color} />
        <Link to={`/cars/${car.id}`} className="flex min-w-0 flex-1 flex-col rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring">
          <span className="truncate text-headline-semibold text-text-primary">{car.name}</span>
          {car.plate ? (
            <bdi dir="ltr" className="truncate text-caption-1-regular text-text-tertiary">
              {car.plate}
            </bdi>
          ) : null}
        </Link>
        <StatusChip status={status} />
      </div>

      <div className="flex min-h-6 items-center gap-2">
        {holder ? <UserAvatar name={holder.name} color={holder.color} size="sm" /> : null}
        <p className="min-w-0 flex-1 truncate text-body-regular text-text-secondary">{line}</p>
      </div>

      {status.kind === "in_use" ? (
        mine ? (
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" leadingIcon={RiArrowGoBackLine} onClick={() => setConfirmReturn(true)}>
              {t("now.return")}
            </Button>
            <Button variant="secondary" leadingIcon={RiTimeLine} onClick={() => open({ kind: "booking", id: status.current.id })}>
              {t("now.extend")}
            </Button>
          </div>
        ) : (
          <Button variant="secondary" onClick={() => open({ kind: "booking", id: status.current.id })}>
            {t("now.details")}
          </Button>
        )
      ) : (
        <Button leadingIcon={RiKey2Line} onClick={() => open({ kind: "take", car: car.id })}>
          {t("now.takeNow")}
        </Button>
      )}

      {status.kind === "in_use" ? (
        <AlertDialog
          isOpen={confirmReturn}
          onOpenChange={setConfirmReturn}
          variant="default"
          icon={RiArrowGoBackLine}
          title={t("now.returnConfirm", { car: car.name })}
          description={t("now.returnConfirmText")}
          confirmLabel={t("now.return")}
          cancelLabel={t("common.cancel")}
          onConfirm={() => returnBooking.mutateAsync(status.current).then(() => toast.success(t("now.returned")))}
        />
      ) : null}
    </article>
  );
}
