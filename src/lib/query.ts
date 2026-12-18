import { QueryClient } from "@tanstack/react-query";
import i18n from "@/i18n";
import { toast } from "./toast";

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

const codeOf = (error: unknown) => (typeof error === "object" && error !== null ? (error as { code?: string }).code : undefined);

export function isConflict(error: unknown): boolean {
  return codeOf(error) === "23P01";
}

/** Database errors (see supabase/migrations/*_booking_time_guards.sql) → what to tell the user. */
const MESSAGES: Record<string, string> = {
  "23P01": "common.conflict",
  CS001: "book.inPast",
  CS002: "book.endInPast",
  CS003: "book.alreadyFinished",
  CS010: "errors.notFamily",
  CS011: "errors.adminOnly",
  "42501": "errors.adminOnly", // row-level security refused the write
  "23505": "errors.duplicate", // e.g. an email already used by another member
};

/** Show a friendly toast for a failed write. */
export function showError(error: unknown) {
  console.error(error);
  const key = MESSAGES[codeOf(error) ?? ""] ?? "common.error";
  toast.error(i18n.t(key as "common.error"));
}
