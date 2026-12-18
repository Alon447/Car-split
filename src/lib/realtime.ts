import { useEffect } from "react";
import { queryClient, queryKeys } from "./query";
import { supabase } from "./supabase";

const TABLE_KEYS = {
  profiles: queryKeys.profiles,
  cars: queryKeys.cars,
  booking_series: queryKeys.series,
  bookings: queryKeys.bookings,
} as const;

/** Any change made by anyone refreshes the matching queries on every open device. */
export function useRealtimeSync() {
  useEffect(() => {
    let channel = subscribe();

    function subscribe() {
      const ch = supabase.channel("db-changes");
      for (const [table, key] of Object.entries(TABLE_KEYS)) {
        ch.on("postgres_changes", { event: "*", schema: "public", table }, () => {
          void queryClient.invalidateQueries({ queryKey: key });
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
  }, []);
}
