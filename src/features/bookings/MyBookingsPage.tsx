import { useState } from "react";
import { useTranslation } from "react-i18next";
import { RiDeleteBinLine, RiRepeatLine } from "@remixicon/react";
import { addDays, startOfDay } from "date-fns";
import { Button } from "@/components/base/buttons/button";
import { AlertDialog } from "@/components/base/modal/modal";
import { toast } from "@/lib/toast";
import { CarAvatar } from "@/components/app/CarAvatar";
import { Page } from "@/components/app/Page";
import { PageHeader } from "@/components/app/PageHeader";
import { Card, Section } from "@/components/app/Section";
import type { Booking, Car, Series } from "@/lib/supabase";
import { useNow } from "@/lib/useNow";
import { useCars } from "@/features/cars/queries";
import { useMe } from "@/features/groups/CurrentGroup";
import { bookingPhase } from "./availability";
import { BookingRow } from "./BookingRow";
import { useDeleteSeries, useSeriesList, useUserBookings } from "./queries";
import { useSeriesSummary } from "./SeriesSummary";

export function MyBookingsPage() {
  const { t } = useTranslation();
  const me = useMe();
  const now = useNow();
  const [showPast, setShowPast] = useState(false);
  const { data: bookings = [] } = useUserBookings(me.id, addDays(startOfDay(now), -30));
  const { data: allSeries = [] } = useSeriesList();
  const { data: cars = [] } = useCars();
  const carById = new Map(cars.map((c) => [c.id, c]));

  const groups = { in_progress: [] as Booking[], upcoming: [] as Booking[], past: [] as Booking[] };
  // Days of a repeating booking only show for the coming week; the series itself is listed below.
  const weekAhead = addDays(now, 7);
  for (const b of bookings) {
    const phase = bookingPhase(b, now);
    if (phase === "upcoming" && b.series_id && new Date(b.start_at) > weekAhead) continue;
    groups[phase].push(b);
  }
  groups.past.reverse();
  const series = allSeries.filter((s) => s.user_id === me.id && new Date(`${s.ends_on}T23:59`) > now);

  const list = (items: Booking[]) => (
    <Card className="flex flex-col p-2">
      {items.map((b) => (
        <BookingRow key={b.id} booking={b} car={carById.get(b.car_id)} now={now} />
      ))}
    </Card>
  );

  return (
    <Page>
      <PageHeader title={t("my.title")} />
      <div className="flex flex-col gap-6">
        {groups.in_progress.length ? <Section title={t("my.now")} bare>{list(groups.in_progress)}</Section> : null}
        {series.length ? (
          <Section title={t("my.repeating")} bare>
            <Card className="flex flex-col p-2">
              {series.map((s) => (
                <SeriesRow key={s.id} series={s} car={carById.get(s.car_id)} />
              ))}
            </Card>
          </Section>
        ) : null}
        {groups.upcoming.length ? <Section title={t("my.upcoming")} bare>{list(groups.upcoming)}</Section> : null}
        {!groups.in_progress.length && !groups.upcoming.length && !series.length ? (
          <Card className="text-center text-body-regular text-text-secondary">{t("my.empty")}</Card>
        ) : null}
        {groups.past.length ? (
          <div className="flex flex-col gap-2">
            <Button variant="secondary" className="tap self-center" onClick={() => setShowPast((v) => !v)}>
              {showPast ? t("my.hidePast") : t("my.showPast")}
            </Button>
            {showPast ? <Section title={t("my.past")} bare>{list(groups.past)}</Section> : null}
          </div>
        ) : null}
      </div>
    </Page>
  );
}

function SeriesRow({ series, car }: { series: Series; car?: Car }) {
  const { t } = useTranslation();
  const remove = useDeleteSeries();
  const [confirm, setConfirm] = useState(false);
  const { days, hours, until } = useSeriesSummary()(series);

  return (
    <div className="flex items-center gap-3 p-2">
      <CarAvatar name={car?.name ?? ""} photo={car?.avatar_path} emoji={car?.emoji} color={car?.emoji_color} />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="flex items-center gap-1 truncate text-body-medium text-text-primary">
          {car?.name}
          <RiRepeatLine className="size-4 shrink-0 text-foreground-icon-tertiary" aria-hidden />
        </span>
        <span className="text-body-regular text-text-secondary">
          {days}, <bdi dir="ltr">{hours}</bdi>
        </span>
        <span className="text-body-2-regular text-text-tertiary">{until}</span>
      </div>
      <Button className="tap" variant="secondary" size="small" iconOnly leadingIcon={RiDeleteBinLine} aria-label={t("booking.deleteSeries")} onClick={() => setConfirm(true)} />
      <AlertDialog
        isOpen={confirm}
        onOpenChange={setConfirm}
        title={t("booking.deleteSeriesConfirm")}
        description={t("booking.deleteSeriesText")}
        confirmLabel={t("common.delete")}
        cancelLabel={t("common.cancel")}
        onConfirm={() => remove.mutateAsync(series.id).then(() => toast.success(t("booking.seriesDeleted")))}
      />
    </div>
  );
}
