import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { maybe, queryClient, queryKeys, showError, unwrap } from "@/lib/query";
import { supabase, type Booking } from "@/lib/supabase";

const refreshBookings = () =>
  Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.bookings }),
    queryClient.invalidateQueries({ queryKey: queryKeys.series }),
  ]);

/** Bookings that overlap [from, to). */
export function useBookingsInRange(from: Date, to: Date) {
  return useQuery({
    queryKey: queryKeys.bookingsInRange(from, to),
    queryFn: async () =>
      unwrap(
        await supabase
          .from("bookings")
          .select("*")
          .lt("start_at", to.toISOString())
          .gt("end_at", from.toISOString())
          .order("start_at"),
      ),
    placeholderData: keepPreviousData,
  });
}

export function useBooking(id: string | undefined) {
  return useQuery({
    queryKey: [...queryKeys.bookings, "one", id],
    enabled: !!id,
    queryFn: async () => maybe(await supabase.from("bookings").select("*").eq("id", id!).maybeSingle()),
  });
}

/** One person's bookings from `from` onward (My bookings page). */
export function useUserBookings(userId: string, from: Date) {
  return useQuery({
    queryKey: [...queryKeys.bookings, "user", userId, from.toISOString()],
    queryFn: async () =>
      unwrap(
        await supabase
          .from("bookings")
          .select("*")
          .eq("user_id", userId)
          .gt("end_at", from.toISOString())
          .order("start_at"),
      ),
  });
}

export function useSeriesList() {
  return useQuery({
    queryKey: queryKeys.series,
    queryFn: async () => unwrap(await supabase.from("booking_series").select("*").order("created_at")),
  });
}

type BookingInput = Pick<Booking, "car_id" | "user_id" | "start_at" | "end_at"> & {
  note?: string | null;
  series_id?: string | null;
};

export function useCreateBooking() {
  return useMutation({
    mutationFn: async (input: BookingInput) => unwrap(await supabase.from("bookings").insert(input)),
    onSettled: refreshBookings,
    onError: showError,
  });
}

export function useUpdateBooking() {
  return useMutation({
    mutationFn: async ({ id, ...patch }: Partial<Booking> & { id: string }) =>
      unwrap(await supabase.from("bookings").update(patch).eq("id", id)),
    onSettled: refreshBookings,
    onError: showError,
  });
}

export function useDeleteBooking() {
  return useMutation({
    mutationFn: async (id: string) => unwrap(await supabase.from("bookings").delete().eq("id", id)),
    onSettled: refreshBookings,
    onError: showError,
  });
}

/** End an in-progress booking now, freeing the car. */
export function useReturnBooking() {
  return useMutation({
    mutationFn: async (booking: Booking) => {
      const end = Math.max(Date.now(), new Date(booking.start_at).getTime() + 60_000);
      return unwrap(await supabase.from("bookings").update({ end_at: new Date(end).toISOString() }).eq("id", booking.id));
    },
    onSettled: refreshBookings,
    onError: showError,
  });
}

export interface SeriesInput {
  car_id: string;
  user_id: string;
  weekdays: number[];
  start_time: string;
  end_time: string;
  starts_on: string;
  ends_on: string;
  note: string;
  slots: { start_at: string; end_at: string }[];
}

export interface SeriesResult {
  series_id: string;
  created: number;
  skipped: string[];
}

export function useCreateSeries() {
  return useMutation({
    mutationFn: async (input: SeriesInput) =>
      unwrap(
        await supabase.rpc("create_series", {
          p_car_id: input.car_id,
          p_user_id: input.user_id,
          p_weekdays: input.weekdays,
          p_start_time: input.start_time,
          p_end_time: input.end_time,
          p_starts_on: input.starts_on,
          p_ends_on: input.ends_on,
          p_note: input.note,
          p_slots: input.slots,
        }),
      ) as unknown as SeriesResult,
    onSettled: refreshBookings,
    onError: showError,
  });
}

export function useDeleteSeries() {
  return useMutation({
    mutationFn: async (id: string) => unwrap(await supabase.rpc("delete_series", { p_series_id: id })),
    onSettled: refreshBookings,
    onError: showError,
  });
}
