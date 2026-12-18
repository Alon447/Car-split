import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { queryClient } from "@/lib/query";
import { supabase, type Profile } from "@/lib/supabase";
import { useProfiles } from "./queries";

/**
 * Who is signed in. `session` is the Supabase (Google) session; `me` is the
 * family member linked to it by email (see supabase/migrations/*_auth.sql).
 * A session without `me` means the account isn't (or is no longer) in the family.
 */
interface CurrentUser {
  session: Session | null;
  me: Profile | null;
  isLoading: boolean;
  signOut: () => Promise<void>;
}

const CurrentUserContext = createContext<CurrentUser | null>(null);

export function CurrentUserProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setSessionLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next);
      // Data is per account: drop everything cached for the previous one.
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") queryClient.clear();
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id;
  const { data: profiles, isLoading: profilesLoading } = useProfiles(!!userId);
  const me = profiles?.find((p) => p.auth_user_id === userId) ?? null;

  const value: CurrentUser = {
    session,
    me,
    isLoading: sessionLoading || (!!userId && profilesLoading),
    signOut: async () => {
      await supabase.auth.signOut();
    },
  };
  return <CurrentUserContext.Provider value={value}>{children}</CurrentUserContext.Provider>;
}

export function useCurrentUser(): CurrentUser {
  const value = useContext(CurrentUserContext);
  if (!value) throw new Error("useCurrentUser must be used inside CurrentUserProvider");
  return value;
}

/** The signed-in family member. Only call below the route guard, where it is always set. */
export function useMe(): Profile {
  const { me } = useCurrentUser();
  if (!me) throw new Error("No current user");
  return me;
}
