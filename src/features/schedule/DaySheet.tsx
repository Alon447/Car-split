import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";
import { RiAddLine, RiTimeLine } from "@remixicon/react";
import { addDays, parseISO, startOfDay } from "date-fns";
import { Button } from "@/components/base/buttons/button";
import { DrawerBody, DrawerFooter, DrawerHeader } from "@/components/base/drawer/drawer";
import { useLang } from "@/i18n/useLang";
import { ceilToStep, formatDay, formatShortDate, HOUR } from "@/lib/time";
import { useNow } from "@/lib/useNow";
import { startOf } from "@/features/bookings/availability";
import { useBookingsInRange } from "@/features/bookings/queries";
import { Sheet } from "@/features/bookings/Sheet";
import { useSheet } from "@/features/bookings/sheets";
import { useCars } from "@/features/cars/queries";
import { useMe } from "@/features/groups/CurrentGroup";
import { useProfileMap } from "@/features/people/queries";
import { AgendaRow } from "./AgendaRow";

/**
 * Schedule → Month → a day: that day's bookings in a sheet (bottom sheet on phones, side
 * panel on desktop), so you stay in the month. Tapping a booking opens it; Back returns
 * here. Follows the Schedule's person filter (`person` in the URL).
 */
export function DaySheet({ day: iso }: { day: string }) {
  const { t } = useTranslation();
  const { locale, dayLabels } = useLang();
  const now = useNow();
  const me = useMe();
  const people = useProfileMap();
  const { open } = useSheet();
  const [params, setParams] = useSearchParams();
  const person = params.get("person");
  const { data: cars = [] } = useCars();
  const carById = new Map(cars.map((c) => [c.id, c]));
  const day = startOfDay(parseISO(iso));
  const dayEnd = addDays(day, 1);
  const { data: all = [], isLoading } = useBookingsInRange(day, dayEnd);
  const bookings = all
    .filter((b) => (!person || b.user_id === person) && carById.has(b.car_id))
    .sort((a, b) => startOf(a).getTime() - startOf(b).getTime());

  const relative = formatDay(day, locale, dayLabels, now);
  const title = relative === formatShortDate(day, locale) ? relative : `${relative}, ${formatShortDate(day, locale)}`;

  // 08:00 that day, or the next quarter hour if that's already past.
  const book = () => {
    let start = new Date(day.getTime() + 8 * HOUR);
    if (start < now) start = ceilToStep(now);
    open({ kind: "book", start: start.toISOString(), end: new Date(start.getTime() + 2 * HOUR).toISOString() });
  };

  const showDayView = () =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      ["sheet", "day"].forEach((p) => next.delete(p));
      next.set("view", "day");
      next.set("date", iso);
      return next;
    });

  return (
    <Sheet label={title}>
      <DrawerHeader title={title} closeLabel={t("common.close")} />
      <DrawerBody className="flex flex-col gap-1">
        {bookings.length ? (
          bookings.map((b) => (
            <AgendaRow key={b.id} booking={b} car={carById.get(b.car_id)} person={people.get(b.user_id)} meId={me.id} day={day} now={now} />
          ))
        ) : isLoading ? null : (
          <p className="p-2 text-body-regular text-text-secondary">{t("schedule.dayFree")}</p>
        )}
      </DrawerBody>
      <DrawerFooter className="flex-col items-stretch gap-2">
        {dayEnd > now ? (
          <Button className="tap w-full" leadingIcon={RiAddLine} onClick={book}>
            {t("now.book")}
          </Button>
        ) : null}
        <Button className="tap w-full" variant="secondary" leadingIcon={RiTimeLine} onClick={showDayView}>
          {t("schedule.openDay")}
        </Button>
      </DrawerFooter>
    </Sheet>
  );
}
