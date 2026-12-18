import { useState } from "react";
import { useTranslation } from "react-i18next";
import { RiArrowGoBackLine, RiDeleteBinLine, RiEditLine, RiRepeatLine, RiRestartLine } from "@remixicon/react";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { DrawerBody, DrawerFooter, DrawerHeader } from "@/components/base/drawer/drawer";
import { AlertDialog } from "@/components/base/modal/modal";
import { Spinner } from "@/components/base/spinner/spinner";
import { toast } from "@/lib/toast";
import { CarIcon } from "@/components/app/CarIcon";
import { UserAvatar } from "@/components/app/UserAvatar";
import { useLang } from "@/i18n/useLang";
import type { Booking } from "@/lib/supabase";
import { MINUTE, formatRange, formatTime } from "@/lib/time";
import { useNow } from "@/lib/useNow";
import { useCars } from "@/features/cars/queries";
import { useMe } from "@/features/people/CurrentUser";
import { useProfileMap } from "@/features/people/queries";
import { bookingPhase, endOf, nextBookingAfter, startOf } from "./availability";
import { useBooking, useBookingsInRange, useCreateBooking, useDeleteBooking, useDeleteSeries, useReturnBooking, useSeriesList, useUpdateBooking } from "./queries";
import { useSeriesSummary } from "./SeriesSummary";
import { Sheet } from "./Sheet";
import { useSheet } from "./sheets";

const PHASE = {
  in_progress: { color: "rose", label: "booking.inProgress" },
  upcoming: { color: "blue", label: "booking.upcoming" },
  past: { color: "neutral", label: "booking.past" },
} as const;

export function BookingDetails({ id }: { id: string }) {
  const { t } = useTranslation();
  const { data: booking, isLoading } = useBooking(id);
  return (
    <Sheet label={t("booking.title")}>
      {booking ? (
        <Details booking={booking} />
      ) : (
        <>
          <DrawerHeader title={t("booking.title")} closeLabel={t("common.close")} />
          <DrawerBody>{isLoading ? <Spinner /> : t("booking.notFound")}</DrawerBody>
        </>
      )}
    </Sheet>
  );
}

function Details({ booking }: { booking: Booking }) {
  const { t } = useTranslation();
  const { locale, dayLabels } = useLang();
  const me = useMe();
  const now = useNow();
  const people = useProfileMap();
  const { open, close } = useSheet();
  const car = useCars().data?.find((c) => c.id === booking.car_id);
  const series = useSeriesList().data?.find((s) => s.id === booking.series_id);
  const summarize = useSeriesSummary();
  const seriesText = series ? summarize(series) : null;
  const person = people.get(booking.user_id);
  const phase = bookingPhase(booking, now);
  const canEdit = booking.user_id === me.id || me.role === "admin";

  // The next booking of the same car limits how far "Extend" can go.
  const end = endOf(booking);
  const { data: later = [] } = useBookingsInRange(end, new Date(end.getTime() + 24 * 60 * MINUTE));
  const next = nextBookingAfter(booking.car_id, new Date(end.getTime() - 1), later, booking.id);

  const update = useUpdateBooking();
  const remove = useDeleteBooking();
  const create = useCreateBooking();

  // Same car, same hours, on the next day that is still ahead.
  const bookAgain = () => {
    const start = startOf(booking);
    const length = end.getTime() - start.getTime();
    const next = new Date(start);
    while (next <= now) next.setDate(next.getDate() + 1);
    open({ kind: "book", car: booking.car_id, start: next.toISOString(), end: new Date(next.getTime() + length).toISOString() });
  };
  const returnNow = useReturnBooking();
  const deleteSeries = useDeleteSeries();
  const [confirm, setConfirm] = useState<"cancel" | "series" | null>(null);

  const extend = (minutes: number) => {
    const newEnd = new Date(end.getTime() + minutes * MINUTE);
    update.mutate(
      { id: booking.id, end_at: newEnd.toISOString() },
      { onSuccess: () => toast.success(t("booking.extended", { time: formatTime(newEnd, locale) })) },
    );
  };
  const canExtend = (minutes: number) => !next || startOf(next).getTime() >= end.getTime() + minutes * MINUTE;

  return (
    <>
      <DrawerHeader title={car?.name ?? t("booking.title")} closeLabel={t("common.close")} />
      <DrawerBody className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <CarIcon color={car?.color ?? 1} />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="text-headline-medium text-text-primary">{formatRange(startOf(booking), end, locale, dayLabels, now)}</span>
            {car?.plate ? <bdi dir="ltr" className="text-caption-1-regular text-text-tertiary">{car.plate}</bdi> : null}
          </div>
          <Chip color={PHASE[phase].color}>{t(PHASE[phase].label)}</Chip>
        </div>

        <div className="flex items-center gap-2">
          {person ? <UserAvatar name={person.name} color={person.color} size="md" /> : null}
          <span className="text-body-medium text-text-primary">{person?.id === me.id ? t("common.you") : person?.name}</span>
        </div>

        {booking.note ? <p className="rounded-2xl bg-background-secondary-default p-3 text-body-regular text-text-primary">{booking.note}</p> : null}

        {series && seriesText ? (
          <div className="flex items-start gap-2 rounded-2xl border border-border-button-default p-3">
            <RiRepeatLine className="mt-0.5 size-5 shrink-0 text-foreground-icon-secondary" aria-hidden />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-body-medium text-text-primary">{t("booking.partOfSeries")}</span>
              <span className="text-body-regular text-text-secondary">
                {seriesText.days}, <bdi dir="ltr">{seriesText.hours}</bdi>, {seriesText.until}
              </span>
            </div>
          </div>
        ) : null}

        {!canEdit && phase !== "past" ? (
          <p className="text-body-regular text-text-secondary">{t("booking.readOnly", { name: person?.name ?? "" })}</p>
        ) : null}

        {canEdit && phase === "in_progress" ? (
          <div className="grid grid-cols-2 gap-2">
            <Button className="tap" variant="secondary" disabled={!canExtend(30) || update.isPending} onClick={() => extend(30)}>
              {t("booking.extend30")}
            </Button>
            <Button className="tap" variant="secondary" disabled={!canExtend(60) || update.isPending} onClick={() => extend(60)}>
              {t("booking.extend60")}
            </Button>
          </div>
        ) : null}

        {canEdit && series && me.id === series.user_id ? (
          <Button variant="secondary" leadingIcon={RiDeleteBinLine} className="tap self-start" onClick={() => setConfirm("series")}>
            {t("booking.deleteSeries")}
          </Button>
        ) : null}
      </DrawerBody>

      {canEdit && phase !== "past" ? (
        <DrawerFooter>
          {phase === "upcoming" ? (
            <>
              <Button className="tap" variant="secondary" leadingIcon={RiDeleteBinLine} onClick={() => setConfirm("cancel")}>
                {t("booking.cancelBooking")}
              </Button>
              <Button className="tap" leadingIcon={RiEditLine} onClick={() => open({ kind: "edit", id: booking.id })}>
                {t("common.edit")}
              </Button>
            </>
          ) : (
            <Button className="tap"
              leadingIcon={RiArrowGoBackLine}
              disabled={returnNow.isPending}
              onClick={() =>
                returnNow.mutate(booking, {
                  onSuccess: () => {
                    toast.success(t("now.returned"));
                    close();
                  },
                })
              }
            >
              {t("booking.returnNow")}
            </Button>
          )}
        </DrawerFooter>
      ) : null}

      {phase === "past" ? (
        <DrawerFooter>
          <Button className="tap" leadingIcon={RiRestartLine} onClick={bookAgain}>
            {t("booking.bookAgain")}
          </Button>
        </DrawerFooter>
      ) : null}

      <AlertDialog
        isOpen={confirm === "cancel"}
        onOpenChange={(o) => !o && setConfirm(null)}
        title={t("booking.cancelConfirm")}
        description={t("booking.cancelConfirmText")}
        confirmLabel={t("booking.cancelBooking")}
        cancelLabel={t("booking.keep")}
        onConfirm={() =>
          remove.mutateAsync(booking.id).then(() => {
            const { car_id, user_id, start_at, end_at, note, series_id } = booking;
            toast.success(t("booking.cancelled"), {
              duration: 8000,
              actions: [{ label: t("common.undo"), onClick: () => create.mutate({ car_id, user_id, start_at, end_at, note, series_id }) }],
            });
            close();
          })
        }
      />
      <AlertDialog
        isOpen={confirm === "series"}
        onOpenChange={(o) => !o && setConfirm(null)}
        title={t("booking.deleteSeriesConfirm")}
        description={t("booking.deleteSeriesText")}
        confirmLabel={t("common.delete")}
        cancelLabel={t("common.cancel")}
        onConfirm={() =>
          deleteSeries.mutateAsync(series!.id).then(() => {
            toast.success(t("booking.seriesDeleted"));
            close();
          })
        }
      />
    </>
  );
}
