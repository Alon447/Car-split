import { addDays, startOfDay } from "date-fns";
import type { Booking } from "@/lib/supabase";
import { endOf, startOf } from "@/features/bookings/availability";

/**
 * Each booking is listed under every day it covers within [from, until), so a
 * Sunday–Thursday booking shows on all five days. A booking that ends exactly at
 * midnight doesn't appear on the next day. Days in order, each day's bookings by start.
 */
export function groupByDay(bookings: Booking[], from: Date, until: Date): [Date, Booking[]][] {
  const map = new Map<number, Booking[]>();
  for (const b of bookings) {
    const end = endOf(b);
    for (let day = startOfDay(startOf(b) < from ? from : startOf(b)); day < end && day < until; day = addDays(day, 1)) {
      map.set(day.getTime(), [...(map.get(day.getTime()) ?? []), b]);
    }
  }
  return [...map.entries()]
    .sort(([a], [b]) => a - b)
    .map(([d, items]) => [new Date(d), items.sort((x, y) => startOf(x).getTime() - startOf(y).getTime())]);
}
