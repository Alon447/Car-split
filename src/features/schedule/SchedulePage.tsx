import { useState } from "react";
import { useTranslation } from "react-i18next";
import { RiArrowLeftSLine, RiArrowRightSLine } from "@remixicon/react";
import { addDays, addMonths, startOfDay, startOfWeek } from "date-fns";
import { Button } from "@/components/base/buttons/button";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control/segmented-control";
import { Page } from "@/components/app/Page";
import { PageHeader } from "@/components/app/PageHeader";
import { ChoiceChip } from "@/components/app/ChoiceChip";
import { UserAvatar } from "@/components/app/UserAvatar";
import { useLang } from "@/i18n/useLang";
import { formatDay, formatShortDate } from "@/lib/time";
import { useNow } from "@/lib/useNow";
import { useBookingsInRange } from "@/features/bookings/queries";
import { useCars } from "@/features/cars/queries";
import { useProfileMap, useProfiles } from "@/features/people/queries";
import { DayTimeline } from "./DayTimeline";
import { MonthGrid, monthRange } from "./MonthGrid";
import { WeekGrid } from "./WeekGrid";

type View = "day" | "week" | "month";

/** The range a view shows around `anchor`. Weeks start on Sunday, as in Israel. */
function rangeOf(view: View, anchor: Date): [Date, Date] {
  if (view === "day") return [anchor, addDays(anchor, 1)];
  if (view === "week") {
    const from = startOfWeek(anchor, { weekStartsOn: 0 });
    return [from, addDays(from, 7)];
  }
  return monthRange(anchor);
}

export function SchedulePage() {
  const { t } = useTranslation();
  const { locale, dayLabels } = useLang();
  const now = useNow();
  const people = useProfileMap();
  const { data: profiles = [] } = useProfiles();
  const { data: cars = [] } = useCars();
  const [view, setView] = useState<View>("day");
  const [anchor, setAnchor] = useState(() => startOfDay(new Date()));
  const [person, setPerson] = useState<string | null>(null);

  const [from, to] = rangeOf(view, anchor);
  const { data: all = [] } = useBookingsInRange(from, to);
  const bookings = person ? all.filter((b) => b.user_id === person) : all;

  const step = (dir: 1 | -1) =>
    setAnchor((d) => (view === "month" ? addMonths(d, dir) : addDays(d, dir * (view === "day" ? 1 : 7))));
  const label =
    view === "day"
      ? formatDay(anchor, locale, dayLabels, now)
      : view === "week"
        ? `${formatShortDate(from, locale)} – ${formatShortDate(addDays(to, -1), locale)}`
        : new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(anchor);
  const showsToday = view === "month" ? anchor.getMonth() === now.getMonth() && anchor.getFullYear() === now.getFullYear() : now >= from && now < to;

  return (
    <Page width="wide">
      <PageHeader title={t("schedule.title")} />

      <div className="flex flex-col gap-3">
        {/* Its own row, full width on phones, so the page title never gets cut off. */}
        <SegmentedControl
          aria-label={t("schedule.title")}
          selectedKeys={[view]}
          onSelectionChange={(keys) => {
            const next = [...keys][0];
            if (next) setView(next as View);
          }}
          className="w-full md:w-auto md:self-start"
        >
          <SegmentedControlItem id="day" className="tap flex-1 md:flex-none">
            {t("schedule.day")}
          </SegmentedControlItem>
          <SegmentedControlItem id="week" className="tap flex-1 md:flex-none">
            {t("schedule.week")}
          </SegmentedControlItem>
          <SegmentedControlItem id="month" className="tap flex-1 md:flex-none">
            {t("schedule.month")}
          </SegmentedControlItem>
        </SegmentedControl>
        <div className="flex items-center gap-2">
          <Button className="tap" variant="secondary" size="small" iconOnly leadingIcon={RiArrowLeftSLine} aria-label={t("schedule.prev")} onClick={() => step(-1)} />
          <span className="min-w-0 flex-1 truncate text-center text-headline-medium text-text-primary">{label}</span>
          <Button className="tap" variant="secondary" size="small" iconOnly leadingIcon={RiArrowRightSLine} aria-label={t("schedule.next")} onClick={() => step(1)} />
          {!showsToday ? (
            <Button className="tap" variant="secondary" size="small" onClick={() => setAnchor(startOfDay(new Date()))}>
              {t("common.today")}
            </Button>
          ) : null}
        </div>

        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label={t("schedule.everyone")}>
          <ChoiceChip active={person === null} onClick={() => setPerson(null)}>
            {t("schedule.everyone")}
          </ChoiceChip>
          {profiles.map((p) => (
            <ChoiceChip key={p.id} active={person === p.id} onClick={() => setPerson(person === p.id ? null : p.id)}>
              <UserAvatar name={p.name} color={p.color} photo={p.avatarPath} size="xs" />
              {p.name}
            </ChoiceChip>
          ))}
        </div>

        {view === "day" ? (
          <DayTimeline day={anchor} cars={cars} bookings={bookings} people={people} now={now} />
        ) : view === "week" ? (
          <WeekGrid weekStart={from} cars={cars} bookings={bookings} people={people} now={now} />
        ) : (
          <MonthGrid
            month={anchor}
            cars={cars}
            bookings={bookings}
            people={people}
            now={now}
            onPickDay={(day) => {
              setAnchor(startOfDay(day));
              setView("day");
            }}
          />
        )}
        {bookings.length === 0 ? <p className="text-center text-body-regular text-text-tertiary">{t("schedule.nothing")}</p> : null}
      </div>
    </Page>
  );
}
