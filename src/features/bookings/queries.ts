import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { maybe, queryClient, queryKeys, showError, unwrap } from "@/lib/query";
import { useGroupId } from "@/features/groups/CurrentGroup";
import { supabase, type Booking } from "@/lib/supabase";

const refreshBookings = () =>
  Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.bookings }),
    queryClient.invalidateQueries({ queryKey: queryKeys.series }),
  ]);

/** The current group's bookings that overlap [from, to). */
export function useBookingsInRange(from: Date, to: Date) {
  const groupId = useGroupId();
  return useQuery({
    queryKey: queryKeys.bookingsInRange(groupId, from, to),
    queryFn: async () =>
      unwrap(
        await supabase
          .from("bookings")
          .select("*")
          .eq("group_id", groupId)
          .lt("start_at", to.toISOString())
          .gt("end_at", from.toISOString())
          .order("start_at"),
      ),
    placeholderData: keepPreviousData,
  });
}

/**
 * The group's bookings from today until `until` (Schedule → List). Days of a repeating
 * booking only come back for the coming week: the series is listed once on its own,
 * so six months of a daily commute don't fill the list.
 */
export function useUpcomingBookings(today: Date, until: Date) {
  const groupId = useGroupId();
  const weekAhead = new Date(today.getTime() + 8 * 24 * 60 * 60_000);
  return useQuery({
    queryKey: [...queryKeys.bookings, groupId, "upcoming", today.toISOString(), until.toISOString()],
    queryFn: async () =>
      unwrap(
        await supabase
          .from("bookings")
          .select("*")
          .eq("group_id", groupId)
          .gt("end_at", today.toISOString())
          .lt("start_at", until.toISOString())
          .or(`series_id.is.null,start_at.lt.${weekAhead.toISOString()}`)
          .order("start_at"),
      ),
    placeholderData: keepPreviousData,
  });
}

/**
 * The group's bookings that overlap [from, until) (Schedule → List → Past), newest first.
 * Repeating days included: in the past each one is something that happened.
 */
export function usePastBookings(from: Date, until: Date) {
  const groupId = useGroupId();
  return useQuery({
    queryKey: [...queryKeys.bookings, groupId, "past", from.toISOString(), until.toISOString()],
    queryFn: async () =>
      unwrap(
        await supabase
          .from("bookings")
          .select("*")
          .eq("group_id", groupId)
          .lt("start_at", until.toISOString())
          .gt("end_at", from.toISOString())
          .order("start_at", { ascending: false }),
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

/** One person's bookings in the current group from `from` onward (My bookings page). */
export function useUserBookings(userId: string, from: Date) {
  const groupId = useGroupId();
  return useQuery({
    queryKey: [...queryKeys.bookings, groupId, "user", userId, from.toISOString()],
    queryFn: async () =>
      unwrap(
        await supabase
          .from("bookings")
          .select("*")
          .eq("group_id", groupId)
          .eq("user_id", userId)
          .gt("end_at", from.toISOString())
          .order("start_at"),
      ),
  });
}

export function useSeriesList() {
  const groupId = useGroupId();
  return useQuery({
    queryKey: [...queryKeys.series, groupId],
    queryFn: async () =>
      unwrap(await supabase.from("booking_series").select("*").eq("group_id", groupId).order("created_at")),
  });
}

type BookingInput = Pick<Booking, "car_id" | "user_id" | "start_at" | "end_at"> & {
  note?: string | null;
  series_id?: string | null;
};

export function useCreateBooking() {
  const groupId = useGroupId();
  return useMutation({
    // The database takes the group from the car anyway; sending it keeps the types simple.
    mutationFn: async (input: BookingInput) => unwrap(await supabase.from("bookings").insert({ ...input, group_id: groupId })),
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

/** Start a booking now. "Now" is the database's clock, not the phone's. */
export function useTakeCar() {
  return useMutation({
    mutationFn: async (input: Pick<Booking, "car_id" | "user_id" | "end_at"> & { note?: string | null }) =>
      unwrap(
        await supabase.rpc("take_car", {
          p_car_id: input.car_id,
          p_user_id: input.user_id,
          p_end_at: input.end_at,
          p_note: input.note ?? undefined,
        }),
      ),
    onSettled: refreshBookings,
    onError: showError,
  });
}

/** End an in-progress booking now (the database's clock), freeing the car. */
export function useReturnBooking() {
  return useMutation({
    mutationFn: async (booking: Booking) => unwrap(await supabase.rpc("return_booking", { p_booking_id: booking.id })),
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
