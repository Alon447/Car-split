import { QueryClient } from "@tanstack/react-query";
import i18n from "@/i18n";
import { toast } from "./toast";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, refetchOnWindowFocus: true },
  },
});

/**
 * Group-scoped data puts the group id second (["cars", groupId]), so switching groups
 * never shows another group's cache, and invalidating ["cars"] still hits every group.
 */
export const queryKeys = {
  me: ["me"] as const,
  groups: ["groups"] as const,
  invite: ["invite"] as const,
  profiles: ["profiles"] as const,
  cars: ["cars"] as const,
  series: ["series"] as const,
  bookings: ["bookings"] as const,
  bookingsInRange: (groupId: string, from: Date, to: Date) => ["bookings", groupId, from.toISOString(), to.toISOString()] as const,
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
  CS004: "book.notStarted",
  CS011: "errors.adminOnly",
  CS020: "errors.inviteExpired",
  CS021: "errors.lastAdmin",
  CS022: "errors.notInGroup",
  "42501": "errors.adminOnly", // row-level security refused the write
  otp_expired: "login.codeWrong", // Supabase Auth: wrong or expired email code
  over_email_send_rate_limit: "login.tooMany",
  unreadable_image: "photo.unreadable", // src/lib/avatars.ts
};

/** Show a friendly toast for a failed write. */
export function showError(error: unknown) {
  console.error(error);
  const key = MESSAGES[codeOf(error) ?? ""] ?? "common.error";
  toast.error(i18n.t(key as "common.error"));
}
