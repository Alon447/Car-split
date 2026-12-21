import { useState } from "react";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { differenceInCalendarDays } from "date-fns";
import { Button } from "@/components/base/buttons/button";
import { AlertDialog } from "@/components/base/modal/modal";
import { CarAvatar } from "@/components/app/CarAvatar";
import { UserAvatar } from "@/components/app/UserAvatar";
import { useLang } from "@/i18n/useLang";
import type { Car, Profile } from "@/lib/supabase";
import { formatDay, formatTime, ltr } from "@/lib/time";
import { toast } from "@/lib/toast";
import { endOf, startOf, type CarStatus } from "@/features/bookings/availability";
import { useReturnBooking } from "@/features/bookings/queries";
import { useSheet } from "@/features/bookings/sheets";
import { cx } from "@/utils/cx";

// Same hue in light and dark. In use always shows the holder's avatar instead.
const DOT = { available: "bg-car-available", soon: "bg-car-soon", in_use: "bg-car-in-use" } as const;

interface CarRowProps {
  car: Car;
  status: CarStatus;
  people: Map<string, Profile>;
  meId: string;
  now: Date;
}

/** One car in the "right now" list: who has it, until when, and the one action that fits. */
export function CarRow({ car, status, people, meId, now }: CarRowProps) {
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
  const nameOf = (userId: string) => (userId === meId ? t("common.you") : (people.get(userId)?.name ?? "?"));

  const holder = status.kind === "in_use" ? people.get(status.current.user_id) : undefined;
  const mine = status.kind === "in_use" && status.current.user_id === meId;
  let line: string;
  if (status.kind === "in_use") line = t("status.usedBy", { name: nameOf(status.current.user_id), time: when(endOf(status.current)) });
  else if (status.next) line = t("status.freeUntilBy", { time: when(startOf(status.next)), name: nameOf(status.next.user_id) });
  else line = t("status.freeAllDay");

  return (
    <li className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
      {/* A car in use opens its booking (return, extend); otherwise the car page. */}
      <Link
        to={status.kind === "in_use" ? { search: `?sheet=booking&id=${status.current.id}` } : `/cars/${car.id}`}
        className="tap flex min-w-0 flex-1 items-center gap-3 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
      >
        <CarAvatar name={car.name} photo={car.avatar_path} emoji={car.emoji} color={car.emoji_color} />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-headline-semibold text-text-primary">{car.name}</span>
          {/* The holder's avatar, or a status dot. The words say the same, so color isn't the only signal. */}
          <span className="flex min-w-0 items-center gap-1.5 text-body-regular text-text-secondary">
            {holder ? (
              <UserAvatar name={holder.name} color={holder.color} photo={holder.avatarPath} emoji={holder.emoji} size="xs" />
            ) : (
              <span aria-hidden className={cx("mx-1.5 size-2 shrink-0 rounded-full", DOT[status.kind])} />
            )}
            <span className="truncate">{line}</span>
          </span>
        </span>
      </Link>

      {status.kind !== "in_use" ? (
        <Button className="tap shrink-0" size="small" onClick={() => open({ kind: "book", car: car.id })}>
          {t("now.book")}
        </Button>
      ) : mine ? (
        <Button className="tap shrink-0" size="small" variant="secondary" onClick={() => setConfirmReturn(true)}>
          {t("now.return")}
        </Button>
      ) : (
        <Button className="tap shrink-0" size="small" variant="secondary" onClick={() => open({ kind: "booking", id: status.current.id })}>
          {t("now.details")}
        </Button>
      )}

      {status.kind === "in_use" && mine ? (
        <AlertDialog
          isOpen={confirmReturn}
          onOpenChange={setConfirmReturn}
          variant="default"
          title={t("now.returnConfirm", { car: car.name })}
          description={t("now.returnConfirmText")}
          confirmLabel={t("now.return")}
          cancelLabel={t("common.cancel")}
          onConfirm={() => returnBooking.mutateAsync(status.current).then(() => toast.success(t("now.returned")))}
        />
      ) : null}
    </li>
  );
}
