import type { Booking } from "@/lib/supabase";
import { HOUR } from "@/lib/time";

/** A car counts as "booked soon" when its next booking starts within this window. */
const SOON_MS = 2 * HOUR;

export const startOf = (b: Booking) => new Date(b.start_at);
export const endOf = (b: Booking) => new Date(b.end_at);

export function overlaps(b: Booking, start: Date, end: Date): boolean {
  return startOf(b) < end && endOf(b) > start;
}

export type CarStatus =
  | { kind: "in_use"; current: Booking; next?: Booking }
  | { kind: "soon"; next: Booking }
  | { kind: "available"; next?: Booking };

/** Status is never stored: it is derived from the bookings and the clock. */
export function getCarStatus(carId: string, bookings: Booking[], now: Date): CarStatus {
  const own = bookings.filter((b) => b.car_id === carId && endOf(b) > now).sort((a, b) => a.start_at.localeCompare(b.start_at));
  const current = own.find((b) => startOf(b) <= now);
  const next = own.find((b) => startOf(b) > now);
  if (current) return { kind: "in_use", current, next };
  if (next && startOf(next).getTime() - now.getTime() <= SOON_MS) return { kind: "soon", next };
  return { kind: "available", next };
}

/** Bookings of `carId` that clash with [start, end), ignoring the booking being edited. */
export function conflictsFor(carId: string, start: Date, end: Date, bookings: Booking[], ignoreId?: string): Booking[] {
  return bookings.filter((b) => b.car_id === carId && b.id !== ignoreId && overlaps(b, start, end));
}

/** The first booking of `carId` that starts after `time`. */
export function nextBookingAfter(carId: string, time: Date, bookings: Booking[], ignoreId?: string): Booking | undefined {
  return bookings
    .filter((b) => b.car_id === carId && b.id !== ignoreId && startOf(b) > time)
    .sort((a, b) => a.start_at.localeCompare(b.start_at))[0];
}

export type BookingPhase = "past" | "in_progress" | "upcoming";

export function bookingPhase(b: Booking, now: Date): BookingPhase {
  if (endOf(b) <= now) return "past";
  if (startOf(b) <= now) return "in_progress";
  return "upcoming";
}
