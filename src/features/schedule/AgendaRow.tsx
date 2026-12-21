import { useTranslation } from "react-i18next";
import { RiRepeatLine } from "@remixicon/react";
import { isSameDay } from "date-fns";
import { Chip } from "@/components/base/badges/chip";
import { CarAvatar } from "@/components/app/CarAvatar";
import { UserAvatar } from "@/components/app/UserAvatar";
import { useLang } from "@/i18n/useLang";
import type { Booking, Car, Profile } from "@/lib/supabase";
import { formatRange, formatTimeRange } from "@/lib/time";
import { bookingPhase, endOf, startOf } from "@/features/bookings/availability";
import { useSheet } from "@/features/bookings/sheets";

interface AgendaRowProps {
  booking: Booking;
  car?: Car;
  person?: Profile;
  meId: string;
  /** The day this row is listed under; the time is shown without it when it fits in that day. */
  day: Date;
  now: Date;
}

/** One booking in the List view: which car, who, and when. Tapping opens the booking. */
export function AgendaRow({ booking, car, person, meId, day, now }: AgendaRowProps) {
  const { t } = useTranslation();
  const { locale, dayLabels } = useLang();
  const { open } = useSheet();
  const start = startOf(booking);
  const end = endOf(booking);
  const withinDay = isSameDay(start, day) && (isSameDay(end, day) || end.getTime() === new Date(day).setHours(24, 0, 0, 0));
  const when = withinDay ? formatTimeRange(start, end, locale) : formatRange(start, end, locale, dayLabels, now);
  const who = person?.id === meId ? t("common.you") : (person?.name ?? "?");

  return (
    <button
      type="button"
      onClick={() => open({ kind: "booking", id: booking.id })}
      className="tap flex w-full items-center gap-3 rounded-2xl p-2 text-start outline-none transition-colors hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
    >
      <CarAvatar name={car?.name ?? ""} photo={car?.avatar_path} emoji={car?.emoji} color={car?.emoji_color} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-center gap-1 truncate text-body-medium text-text-primary">
          {car?.name}
          {booking.series_id ? <RiRepeatLine className="size-4 shrink-0 text-foreground-icon-tertiary" aria-label={t("booking.partOfSeries")} /> : null}
        </span>
        <span className="flex min-w-0 items-center gap-1.5 text-body-regular text-text-secondary">
          {person ? <UserAvatar name={person.name} color={person.color} photo={person.avatarPath} emoji={person.emoji} size="xs" /> : null}
          <span className="truncate">
            {who}, {when}
          </span>
        </span>
        {booking.note ? <span className="truncate text-body-2-regular text-text-tertiary">{booking.note}</span> : null}
      </span>
      {bookingPhase(booking, now) === "in_progress" ? <Chip color="rose">{t("booking.inProgress")}</Chip> : null}
    </button>
  );
}
