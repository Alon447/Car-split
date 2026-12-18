import { useEffect } from "react";
import { queryClient, queryKeys } from "./query";
import { supabase } from "./supabase";

const TABLE_KEYS = {
  profiles: [queryKeys.profiles, queryKeys.me],
  groups: [queryKeys.groups],
  group_members: [queryKeys.profiles, queryKeys.groups],
  cars: [queryKeys.cars],
  booking_series: [queryKeys.series],
  bookings: [queryKeys.bookings],
} as const;

/**
 * Any change made by anyone refreshes the matching queries on every open device.
 * Realtime only delivers rows the signed-in user may read (RLS: their own groups),
 * so this (re)subscribes per account and does nothing when signed out. Query keys
 * carry the group id, so a change in another of your groups only costs a refetch.
 */
let channelCount = 0;

export function useRealtimeSync(userId: string | undefined) {
  useEffect(() => {
    if (!userId) return;
    let channel = subscribe();

    function subscribe() {
      // A fresh name each time: the client reuses a channel with the same name, so
      // resubscribing right after removeChannel() (StrictMode, coming back to the tab)
      // would otherwise get the channel that is being closed and receive nothing.
      const ch = supabase.channel(`db-changes-${++channelCount}`);
      for (const [table, keys] of Object.entries(TABLE_KEYS)) {
        ch.on("postgres_changes", { event: "*", schema: "public", table }, () => {
          for (const key of keys) void queryClient.invalidateQueries({ queryKey: key });
        });
      }
      return ch.subscribe();
    }

    // Phones drop sockets in the background: resubscribe and refetch on return.
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      void supabase.removeChannel(channel);
      channel = subscribe();
      void queryClient.invalidateQueries();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      void supabase.removeChannel(channel);
    };
  }, [userId]);
}
