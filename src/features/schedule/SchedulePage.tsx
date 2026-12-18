import { useState } from "react";
import { useTranslation } from "react-i18next";
import { RiArrowLeftSLine, RiArrowRightSLine } from "@remixicon/react";
import { addDays, startOfDay, startOfWeek } from "date-fns";
import { Button } from "@/components/base/buttons/button";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control/segmented-control";
import { PageHeader } from "@/components/app/PageHeader";
import { UserAvatar } from "@/components/app/UserAvatar";
import { useLang } from "@/i18n/useLang";
import { formatDay, formatShortDate } from "@/lib/time";
import { useNow } from "@/lib/useNow";
import { cx } from "@/utils/cx";
import { useBookingsInRange } from "@/features/bookings/queries";
import { useCars } from "@/features/cars/queries";
import { useProfileMap, useProfiles } from "@/features/people/queries";
import { DayTimeline } from "./DayTimeline";
import { WeekGrid } from "./WeekGrid";

type View = "day" | "week";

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

  // Weeks start on Sunday, as in Israel.
  const from = view === "day" ? anchor : startOfWeek(anchor, { weekStartsOn: 0 });
  const to = addDays(from, view === "day" ? 1 : 7);
  const { data: all = [] } = useBookingsInRange(from, to);
  const bookings = person ? all.filter((b) => b.user_id === person) : all;

  const step = (dir: 1 | -1) => setAnchor((d) => addDays(d, dir * (view === "day" ? 1 : 7)));
  const label =
    view === "day"
      ? formatDay(anchor, locale, dayLabels, now)
      : `${formatShortDate(from, locale)} – ${formatShortDate(addDays(to, -1), locale)}`;

  return (
    <>
      <PageHeader
        title={t("schedule.title")}
        actions={
          <SegmentedControl
            aria-label={t("schedule.title")}
            selectedKeys={[view]}
            onSelectionChange={(keys) => {
              const next = [...keys][0];
              if (next) setView(next as View);
            }}
          >
            <SegmentedControlItem id="day">{t("schedule.day")}</SegmentedControlItem>
            <SegmentedControlItem id="week">{t("schedule.week")}</SegmentedControlItem>
          </SegmentedControl>
        }
      />

      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="small" iconOnly leadingIcon={RiArrowLeftSLine} aria-label={t("schedule.prev")} onClick={() => step(-1)} />
          <span className="min-w-0 flex-1 truncate text-center text-headline-medium text-text-primary">{label}</span>
          <Button variant="secondary" size="small" iconOnly leadingIcon={RiArrowRightSLine} aria-label={t("schedule.next")} onClick={() => step(1)} />
          {now < from || now >= to ? (
            <Button variant="secondary" size="small" onClick={() => setAnchor(startOfDay(new Date()))}>
              {t("common.today")}
            </Button>
          ) : null}
        </div>

        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label={t("schedule.everyone")}>
          <FilterChip active={person === null} onClick={() => setPerson(null)}>
            {t("schedule.everyone")}
          </FilterChip>
          {profiles.map((p) => (
            <FilterChip key={p.id} active={person === p.id} onClick={() => setPerson(person === p.id ? null : p.id)}>
              <UserAvatar name={p.name} color={p.color} size="xs" />
              {p.name}
            </FilterChip>
          ))}
        </div>

        {view === "day" ? (
          <DayTimeline day={anchor} cars={cars} bookings={bookings} people={people} now={now} />
        ) : (
          <WeekGrid weekStart={from} cars={cars} bookings={bookings} people={people} now={now} />
        )}
        {bookings.length === 0 ? <p className="text-center text-body-regular text-text-tertiary">{t("schedule.nothing")}</p> : null}
      </div>
    </>
  );
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cx(
        "flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-body-medium outline-none transition-colors",
        "focus-visible:ring-2 focus-visible:ring-border-focus-ring",
        active
          ? "border-accent-500 bg-pill-tab-blue-selected-background text-accent-600"
          : "border-border-button-default bg-background-primary-default text-text-secondary hover:border-border-button-hover",
        "has-[span[role=img]]:ps-1",
      )}
    >
      {children}
    </button>
  );
}
