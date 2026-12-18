import { createContext, useContext, useState, type ReactNode } from "react";
import type { Profile } from "@/lib/supabase";
import { useProfiles } from "./queries";

/**
 * Stand-in for login: the device remembers which family member is using it.
 * Replaced by the Google session in Phase 9.
 */
const STORAGE_KEY = "carsplit:me";

interface CurrentUser {
  me: Profile | null;
  isLoading: boolean;
  setMe: (id: string | null) => void;
}

const CurrentUserContext = createContext<CurrentUser | null>(null);

export function CurrentUserProvider({ children }: { children: ReactNode }) {
  const { data: profiles, isLoading } = useProfiles();
  const [meId, setMeId] = useState(() => localStorage.getItem(STORAGE_KEY));

  const setMe = (id: string | null) => {
    if (id) localStorage.setItem(STORAGE_KEY, id);
    else localStorage.removeItem(STORAGE_KEY);
    setMeId(id);
  };

  // A removed member falls back to the picker.
  const me = profiles?.find((p) => p.id === meId) ?? null;

  return <CurrentUserContext.Provider value={{ me, isLoading, setMe }}>{children}</CurrentUserContext.Provider>;
}

export function useCurrentUser(): CurrentUser {
  const value = useContext(CurrentUserContext);
  if (!value) throw new Error("useCurrentUser must be used inside CurrentUserProvider");
  return value;
}

/** The signed-in person. Only call below the route guard, where it is always set. */
export function useMe(): Profile {
  const { me } = useCurrentUser();
  if (!me) throw new Error("No current user");
  return me;
}
