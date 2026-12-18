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
export type Profile = Tables["profiles"]["Row"];
export type Car = Tables["cars"]["Row"];
export type Booking = Tables["bookings"]["Row"];
export type Series = Tables["booking_series"]["Row"];
