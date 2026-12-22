import { useTranslation } from "react-i18next";
import { RiArrowLeftSLine, RiArrowRightSLine, RiHistoryLine, RiTeamLine } from "@remixicon/react";
import { addDays, addMonths, format, startOfDay, startOfWeek } from "date-fns";
import { Button } from "@/components/base/buttons/button";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control/segmented-control";
import { Page } from "@/components/app/Page";
import { PageHeader } from "@/components/app/PageHeader";
import { ChoiceChip } from "@/components/app/ChoiceChip";
import { UserAvatar } from "@/components/app/UserAvatar";
import { useLang } from "@/i18n/useLang";
import { formatDay, ltr } from "@/lib/time";
import { useNow } from "@/lib/useNow";
import { useBookingsInRange } from "@/features/bookings/queries";
import { useSheet } from "@/features/bookings/sheets";
import { useCars } from "@/features/cars/queries";
import { useMe } from "@/features/groups/CurrentGroup";
import { useProfiles } from "@/features/people/queries";
import { AgendaList } from "./AgendaList";
import { DayTimeline } from "./DayTimeline";
import { carLanes, usePersonLanes, type By } from "./lanes";
import { MonthGrid, monthRange } from "./MonthGrid";
import { PastList } from "./PastList";
import { useScheduleParams, type View } from "./useScheduleParams";
import { useSwipe } from "./useSwipe";
import { WeekGrid } from "./WeekGrid";

type GridView = Exclude<View, "list">;

/** The range a view shows around `anchor`. Weeks start on Sunday, as in Israel. */
function rangeOf(view: GridView, anchor: Date): [Date, Date] {
  if (view === "day") return [anchor, addDays(anchor, 1)];
  if (view === "week") {
    const from = startOfWeek(anchor, { weekStartsOn: 0 });
    return [from, addDays(from, 7)];
  }
  return monthRange(anchor);
}

const stepFrom = (view: GridView, anchor: Date, dir: 1 | -1) =>
  view === "month" ? addMonths(anchor, dir) : addDays(anchor, dir * (view === "day" ? 1 : 7));

// List first: the page is for looking ahead. Literal keys so the i18n check sees them.
const VIEWS = [
  ["list", "schedule.list"],
  ["day", "schedule.day"],
  ["week", "schedule.week"],
  ["month", "schedule.month"],
] as const;

/**
 * Who has which car ahead of time. Phones first: at most three short control rows
 * (what, when, who) above the content, so bookings start high on the screen; on wider
 * screens "what" and "when" share one row. Rules and sources: docs/SCHEDULE_REVIEW.md.
 */
export function SchedulePage() {
  const { t } = useTranslation();
  const me = useMe();
  const { data: profiles = [] } = useProfiles();
  const { view, anchor, person, by, past, update } = useScheduleParams();
  const { open } = useSheet();
  const grid = view !== "list";
  const canArrange = view === "day" || view === "week";

  return (
    <Page width="wide">
      <PageHeader title={t("schedule.title")} />

      <div className="flex flex-col gap-3">
        {/* What and when: stacked on phones, one row from tablet width. */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <SegmentedControl
            aria-label={t("schedule.title")}
            selectedKeys={[view]}
            onSelectionChange={(keys) => {
              const next = [...keys][0];
              if (next) update({ view: next as View });
            }}
            className="w-full md:w-auto"
          >
            {VIEWS.map(([v, label]) => (
              <SegmentedControlItem key={v} id={v} className="tap flex-1 md:flex-none">
                {t(label)}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
          {grid ? <DateNav view={view} anchor={anchor} onChange={(a) => update({ anchor: a })} /> : null}
        </div>

        {/* Who: one scrolling chip row. In Day and Week it starts with the "By person" toggle,
            which turns the rows (Day) or columns (Week) into people. */}
        <div className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label={t("schedule.everyone")}>
          {canArrange ? (
            <>
              <ChoiceChip active={by === "person"} onClick={() => update({ by: by === "person" ? "car" : "person" })}>
                <RiTeamLine className="size-4" aria-hidden />
                {t("schedule.byPerson")}
              </ChoiceChip>
              <span aria-hidden className="h-6 w-px shrink-0 bg-separator-border" />
            </>
          ) : grid ? null : (
            // List: the same row starts with "Past", which swaps upcoming bookings for finished ones.
            <>
              <ChoiceChip active={past} onClick={() => update({ past: !past })}>
                <RiHistoryLine className="size-4" aria-hidden />
                {t("schedule.past")}
              </ChoiceChip>
              <span aria-hidden className="h-6 w-px shrink-0 bg-separator-border" />
            </>
          )}
          <ChoiceChip active={person === null} onClick={() => update({ person: null })}>
            {t("schedule.everyone")}
          </ChoiceChip>
          {[...profiles]
            .sort((a, b) => Number(b.id === me.id) - Number(a.id === me.id))
            .map((p) => (
              <ChoiceChip key={p.id} active={person === p.id} onClick={() => update({ person: person === p.id ? null : p.id })}>
                <UserAvatar name={p.name} color={p.color} photo={p.avatarPath} emoji={p.emoji} size="xs" />
                {p.id === me.id ? t("common.you") : p.name}
              </ChoiceChip>
            ))}
        </div>

        {grid ? (
          <Calendar
            view={view}
            anchor={anchor}
            person={person}
            by={canArrange ? by : "car"}
            onStep={(dir) => update({ anchor: stepFrom(view, anchor, dir) })}
            onPickDay={(day) => open({ kind: "day", day: format(day, "yyyy-MM-dd") })}
          />
        ) : past ? (
          <PastList person={person} />
        ) : (
          <AgendaList person={person} />
        )}
      </div>
    </Page>
  );
}

function DateNav({ view, anchor, onChange }: { view: GridView; anchor: Date; onChange: (anchor: Date) => void }) {
  const { t } = useTranslation();
  const { locale, dayLabels } = useLang();
  const now = useNow();
  const [from, to] = rangeOf(view, anchor);
  const label =
    view === "day"
      ? formatDay(anchor, locale, dayLabels, now)
      : view === "week"
        ? // Short weekday names ("א׳ 20/12 – ש׳ 26/12"), so the range fits on a 360 px phone in Hebrew too.
          [from, addDays(to, -1)].map((d) => `${t(`weekday.${d.getDay()}` as "weekday.0")} ${ltr(`${d.getDate()}/${d.getMonth() + 1}`)}`).join(" – ")
        : new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(anchor);
  const showsToday =
    view === "month" ? anchor.getMonth() === now.getMonth() && anchor.getFullYear() === now.getFullYear() : now >= from && now < to;

  return (
    <div className="flex items-center gap-2 md:min-w-80">
      <Button className="tap" variant="secondary" size="small" iconOnly leadingIcon={RiArrowLeftSLine} aria-label={t("schedule.prev")} onClick={() => onChange(stepFrom(view, anchor, -1))} />
      <span aria-live="polite" className="min-w-0 flex-1 truncate text-center text-headline-medium text-text-primary">
        {label}
      </span>
      <Button className="tap" variant="secondary" size="small" iconOnly leadingIcon={RiArrowRightSLine} aria-label={t("schedule.next")} onClick={() => onChange(stepFrom(view, anchor, 1))} />
      {!showsToday ? (
        <Button className="tap" variant="secondary" size="small" onClick={() => onChange(startOfDay(new Date()))}>
          {t("common.today")}
        </Button>
      ) : null}
    </div>
  );
}

interface CalendarProps {
  view: GridView;
  anchor: Date;
  person: string | null;
  by: By;
  onStep: (dir: 1 | -1) => void;
  onPickDay: (day: Date) => void;
}

/** Day, Week and Month: one window of time at a time. Week and Month also move by swiping. */
function Calendar({ view, anchor, person, by, onStep, onPickDay }: CalendarProps) {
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
  // Not in Day: a sideways swipe there scrolls the hours.
  const swipe = useSwipe(onStep);

  return (
    <div className="flex flex-col gap-3" {...(view === "day" ? {} : swipe)}>
      {view === "day" ? (
        <DayTimeline day={anchor} lanes={lanes} by={by} cars={cars} bookings={bookings} people={people} now={now} />
      ) : view === "week" ? (
        <WeekGrid weekStart={from} lanes={lanes} by={by} cars={cars} bookings={bookings} people={people} now={now} />
      ) : (
        <MonthGrid month={anchor} cars={cars} bookings={bookings} people={people} now={now} onPickDay={(day) => onPickDay(startOfDay(day))} />
      )}
      {bookings.length === 0 ? <p className="text-center text-body-regular text-text-tertiary">{t("schedule.nothing")}</p> : null}
    </div>
  );
}
