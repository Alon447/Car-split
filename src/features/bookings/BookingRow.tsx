import { useTranslation } from "react-i18next";
import { RiRepeatLine } from "@remixicon/react";
import { Chip } from "@/components/base/badges/chip";
import { CarAvatar } from "@/components/app/CarAvatar";
import { UserAvatar } from "@/components/app/UserAvatar";
import { useLang } from "@/i18n/useLang";
import type { Booking, Car, Profile } from "@/lib/supabase";
import { formatRange } from "@/lib/time";
import { bookingPhase, endOf, startOf } from "./availability";
import { useSheet } from "./sheets";

interface BookingRowProps {
  booking: Booking;
  car?: Car;
  person?: Profile;
  now: Date;
  /** Show the person instead of the car (car page). */
  showPerson?: boolean;
}

/** One booking in a list. Tapping it opens the booking details. */
export function BookingRow({ booking, car, person, now, showPerson }: BookingRowProps) {
  const { t } = useTranslation();
  const { locale, dayLabels } = useLang();
  const { open } = useSheet();
  const phase = bookingPhase(booking, now);

  return (
    <button
      type="button"
      onClick={() => open({ kind: "booking", id: booking.id })}
      className="tap flex w-full items-center gap-3 rounded-2xl p-2 text-start outline-none transition-colors hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
    >
      {showPerson && person ? (
        <UserAvatar name={person.name} color={person.color} photo={person.avatarPath} emoji={person.emoji} size="lg" />
      ) : (
        <CarAvatar name={car?.name ?? ""} photo={car?.avatar_path} emoji={car?.emoji} color={car?.emoji_color} />
      )}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex items-center gap-1 truncate text-body-medium text-text-primary">
          {showPerson ? person?.name : car?.name}
          {booking.series_id ? <RiRepeatLine className="size-4 shrink-0 text-foreground-icon-tertiary" aria-label={t("booking.partOfSeries")} /> : null}
        </span>
        <span className="truncate text-body-regular text-text-secondary">
          {formatRange(startOf(booking), endOf(booking), locale, dayLabels, now)}
        </span>
        {booking.note ? <span className="truncate text-body-2-regular text-text-tertiary">{booking.note}</span> : null}
      </span>
      {phase === "in_progress" ? <Chip color="rose">{t("booking.inProgress")}</Chip> : null}
    </button>
  );
}
