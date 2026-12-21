import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Session } from "@supabase/supabase-js";
import { maybe, queryClient, queryKeys } from "@/lib/query";
import { supabase } from "@/lib/supabase";

/**
 * Who is signed in. `session` is the Supabase session (Google or email code);
 * `profile` is their row in `profiles`, created by the database on first sign-in.
 * Role and color are per group: see `useMe()` in features/groups/CurrentGroup.
 */
interface CurrentUser {
  session: Session | null;
  profile: { id: string; name: string; avatar_path: string | null; emoji: string | null } | null;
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
  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: [...queryKeys.me, userId],
    enabled: !!userId,
    queryFn: async () => maybe(await supabase.from("profiles").select("id, name, avatar_path, emoji").eq("id", userId!).maybeSingle()),
  });

  const value: CurrentUser = {
    session,
    profile: profile ?? null,
    isLoading: sessionLoading || (!!userId && profileLoading),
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
