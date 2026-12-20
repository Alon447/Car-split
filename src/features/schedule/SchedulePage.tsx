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
import { useMe } from "@/features/groups/CurrentGroup";
import { useProfiles } from "@/features/people/queries";
import { AgendaList } from "./AgendaList";
import { DayTimeline } from "./DayTimeline";
import { carLanes, usePersonLanes, type By } from "./lanes";
import { MonthGrid, monthRange } from "./MonthGrid";
import { useScheduleParams, type View } from "./useScheduleParams";
import { WeekGrid } from "./WeekGrid";

/** The range a view shows around `anchor`. Weeks start on Sunday, as in Israel. */
function rangeOf(view: Exclude<View, "list">, anchor: Date): [Date, Date] {
  if (view === "day") return [anchor, addDays(anchor, 1)];
  if (view === "week") {
    const from = startOfWeek(anchor, { weekStartsOn: 0 });
    return [from, addDays(from, 7)];
  }
  return monthRange(anchor);
}

const VIEWS = [
  ["day", "schedule.day"],
  ["week", "schedule.week"],
  ["month", "schedule.month"],
  ["list", "schedule.list"],
] as const;

export function SchedulePage() {
  const { t } = useTranslation();
  const { data: profiles = [] } = useProfiles();
  const { view, anchor, person, by, update } = useScheduleParams();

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
            if (next) update({ view: next as View });
          }}
          className="w-full md:w-auto md:self-start"
        >
          {VIEWS.map(([v, label]) => (
            <SegmentedControlItem key={v} id={v} className="tap flex-1 md:flex-none">
              {t(label)}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>

        {view === "list" ? null : <DateNav view={view} anchor={anchor} onChange={(a) => update({ anchor: a })} />}

        {/* Day and Week can be laid out per person: who takes which car, and when. */}
        {view === "day" || view === "week" ? (
          <SegmentedControl
            aria-label={t("schedule.arrange")}
            variant="plain"
            selectedKeys={[by]}
            onSelectionChange={(keys) => {
              const next = [...keys][0];
              if (next) update({ by: next as By });
            }}
            className="self-start"
          >
            <SegmentedControlItem id="car" className="tap">
              {t("schedule.byCar")}
            </SegmentedControlItem>
            <SegmentedControlItem id="person" className="tap">
              {t("schedule.byPerson")}
            </SegmentedControlItem>
          </SegmentedControl>
        ) : null}

        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label={t("schedule.everyone")}>
          <ChoiceChip active={person === null} onClick={() => update({ person: null })}>
            {t("schedule.everyone")}
          </ChoiceChip>
          {profiles.map((p) => (
            <ChoiceChip key={p.id} active={person === p.id} onClick={() => update({ person: person === p.id ? null : p.id })}>
              <UserAvatar name={p.name} color={p.color} photo={p.avatarPath} size="xs" />
              {p.name}
            </ChoiceChip>
          ))}
        </div>

        {view === "list" ? (
          <AgendaList person={person} />
        ) : (
          <Calendar view={view} anchor={anchor} person={person} by={by} onPickDay={(day) => update({ view: "day", anchor: day })} />
        )}
      </div>
    </Page>
  );
}

function DateNav({ view, anchor, onChange }: { view: Exclude<View, "list">; anchor: Date; onChange: (anchor: Date) => void }) {
  const { t } = useTranslation();
  const { locale, dayLabels } = useLang();
  const now = useNow();
  const [from, to] = rangeOf(view, anchor);
  const step = (dir: 1 | -1) => onChange(view === "month" ? addMonths(anchor, dir) : addDays(anchor, dir * (view === "day" ? 1 : 7)));
  const label =
    view === "day"
      ? formatDay(anchor, locale, dayLabels, now)
      : view === "week"
        ? `${formatShortDate(from, locale)} – ${formatShortDate(addDays(to, -1), locale)}`
        : new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(anchor);
  const showsToday =
    view === "month" ? anchor.getMonth() === now.getMonth() && anchor.getFullYear() === now.getFullYear() : now >= from && now < to;

  return (
    <div className="flex items-center gap-2">
      <Button className="tap" variant="secondary" size="small" iconOnly leadingIcon={RiArrowLeftSLine} aria-label={t("schedule.prev")} onClick={() => step(-1)} />
      <span className="min-w-0 flex-1 truncate text-center text-headline-medium text-text-primary">{label}</span>
      <Button className="tap" variant="secondary" size="small" iconOnly leadingIcon={RiArrowRightSLine} aria-label={t("schedule.next")} onClick={() => step(1)} />
      {!showsToday ? (
        <Button className="tap" variant="secondary" size="small" onClick={() => onChange(startOfDay(new Date()))}>
          {t("common.today")}
        </Button>
      ) : null}
    </div>
  );
}

/** Day, Week and Month: one window of time at a time. */
interface CalendarProps {
  view: Exclude<View, "list">;
  anchor: Date;
  person: string | null;
  by: By;
  onPickDay: (day: Date) => void;
}

function Calendar({ view, anchor, person, by, onPickDay }: CalendarProps) {
  const { t } = useTranslation();
  const now = useNow();
  const me = useMe();
  const { data: profiles = [] } = useProfiles();
  const people = new Map(profiles.map((p) => [p.id, p]));
  const { data: cars = [] } = useCars();
  const [from, to] = rangeOf(view, anchor);
  const { data: all = [] } = useBookingsInRange(from, to);
  const bookings = person ? all.filter((b) => b.user_id === person) : all;
  const personLanes = usePersonLanes(person ? profiles.filter((p) => p.id === person) : profiles, me.id);
  const lanes = by === "person" ? personLanes : carLanes(cars);

  return (
    <>
      {view === "day" ? (
        <DayTimeline day={anchor} lanes={lanes} by={by} cars={cars} bookings={bookings} people={people} now={now} />
      ) : view === "week" ? (
        <WeekGrid weekStart={from} lanes={lanes} by={by} cars={cars} bookings={bookings} people={people} now={now} />
      ) : (
        <MonthGrid month={anchor} cars={cars} bookings={bookings} people={people} now={now} onPickDay={(day) => onPickDay(startOfDay(day))} />
      )}
      {bookings.length === 0 ? <p className="text-center text-body-regular text-text-tertiary">{t("schedule.nothing")}</p> : null}
    </>
  );
}
