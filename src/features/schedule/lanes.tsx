import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { UserAvatar } from "@/components/app/UserAvatar";
import type { Booking, Car, Profile } from "@/lib/supabase";

/** What the rows (Day) or columns (Week) of the schedule are. */
export type By = "car" | "person";

export interface Lane {
  id: string;
  label: ReactNode;
  /** Plain text for screen readers ("Mazda 3", "Dana"). */
  name: string;
  /** Does this booking belong in this lane? */
  has: (b: Booking) => boolean;
  /** Tapping an empty spot books here (prefilled with this car, if it's a car lane). */
  canBook: boolean;
  carId?: string;
}

export function carLanes(cars: Car[]): Lane[] {
  return cars.map((car) => ({
    id: car.id,
    name: car.name,
    label: <span className="line-clamp-2 text-caption-1-medium text-text-primary">{car.name}</span>,
    has: (b) => b.car_id === car.id,
    canBook: true,
    carId: car.id,
  }));
}

/**
 * One lane per person, you first. Only your own lane books on tap: an empty spot in
 * Dana's row isn't a booking for you (admins book for others with "For whom?").
 */
export function usePersonLanes(people: Profile[], meId: string): Lane[] {
  const { t } = useTranslation();
  const ordered = [...people].sort((a, b) => Number(b.id === meId) - Number(a.id === meId));
  return ordered.map((p) => ({
    id: p.id,
    name: p.id === meId ? t("common.you") : p.name,
    label: (
      <span className="flex min-w-0 items-center gap-1.5">
        <UserAvatar name={p.name} color={p.color} photo={p.avatarPath} emoji={p.emoji} size="xs" />
        <span data-lane-name className="line-clamp-2 min-w-0 text-caption-1-medium text-text-primary">
          {p.id === meId ? t("common.you") : p.name}
        </span>
      </span>
    ),
    has: (b) => b.user_id === p.id,
    canBook: p.id === meId,
  }));
}
