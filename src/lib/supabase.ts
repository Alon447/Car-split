import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) {
  throw new Error("Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY. Copy .env.example to .env.local.");
}

// PKCE: Google sends back a one-time ?code=, which the client exchanges for a session on load.
export const supabase = createClient<Database>(url, key, {
  auth: { flowType: "pkce", detectSessionInUrl: true, persistSession: true },
});

type Tables = Database["public"]["Tables"];
export type Role = "admin" | "member";
/** A person as seen in the current group: their name, plus their role and color there. */
export interface Profile {
  id: string;
  name: string;
  role: Role;
  color: number;
  /** Photo path in the avatars bucket, or null for initials. */
  avatarPath: string | null;
  /** Their emoji, shown instead of the initial when there's no photo. */
  emoji: string | null;
}
/** A group you belong to, with your role and color in it. */
export interface Group {
  id: string;
  name: string;
  role: Role;
  color: number;
  /** The group's photo path in the avatars bucket, or null. */
  avatarPath: string | null;
}
export type Car = Tables["cars"]["Row"];
export type Booking = Tables["bookings"]["Row"];
export type Series = Tables["booking_series"]["Row"];
