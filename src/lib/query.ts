import { QueryClient } from "@tanstack/react-query";
import { toast } from "@/components/base/toast/toast";
import i18n from "@/i18n";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, refetchOnWindowFocus: true },
  },
});

export const queryKeys = {
  profiles: ["profiles"] as const,
  cars: ["cars"] as const,
  series: ["series"] as const,
  bookings: ["bookings"] as const,
  bookingsInRange: (from: Date, to: Date) => ["bookings", from.toISOString(), to.toISOString()] as const,
};

/**
 * Throws the Supabase error so TanStack Query treats it as a failure.
 * On success, list queries always return an array, so `null` is dropped.
 * Use `maybe()` for lookups that may find nothing.
 */
export function unwrap<T>({ data, error }: { data: T | null; error: unknown }): T {
  if (error) throw error;
  return data as T;
}

export function maybe<T>({ data, error }: { data: T | null; error: unknown }): T | null {
  if (error) throw error;
  return data;
}

export function isConflict(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: string }).code === "23P01";
}

/** Show a friendly toast for a failed write. */
export function showError(error: unknown) {
  console.error(error);
  toast.error(isConflict(error) ? i18n.t("common.conflict") : i18n.t("common.error"));
}
