import { useMutation, useQuery } from "@tanstack/react-query";
import { queryClient, queryKeys, showError, unwrap } from "@/lib/query";
import { supabase, type Profile } from "@/lib/supabase";

/** Everyone in the family. Only readable when signed in (RLS), so it waits for a session. */
export function useProfiles(enabled = true) {
  return useQuery({
    queryKey: queryKeys.profiles,
    enabled,
    // Name breaks ties: people added together (the seed) share a creation time.
    queryFn: async () => unwrap(await supabase.from("profiles").select("*").order("created_at").order("name")),
  });
}

/** Look up people by id, for showing names and avatars next to bookings. */
export function useProfileMap(): Map<string, Profile> {
  const { data } = useProfiles();
  return new Map((data ?? []).map((p) => [p.id, p]));
}

/** Loose check, so typos are caught before an admin saves (WCAG 3.3.1). Google decides the rest. */
export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());

export function useSaveProfile() {
  return useMutation({
    /** `email` only from admins: it is who may sign in as this person. */
    mutationFn: async (input: { id?: string; name: string; color: number; email?: string }): Promise<Profile> => {
      const row = {
        name: input.name.trim(),
        color: input.color,
        ...(input.email !== undefined ? { email: input.email.trim().toLowerCase() || null } : {}),
      };
      const query = input.id
        ? supabase.from("profiles").update(row).eq("id", input.id)
        : supabase.from("profiles").insert(row);
      return unwrap<Profile>(await query.select().single());
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.profiles }),
    onError: showError,
  });
}

export function useDeleteProfile() {
  return useMutation({
    mutationFn: async (id: string) => unwrap(await supabase.from("profiles").delete().eq("id", id)),
    onSuccess: () => queryClient.invalidateQueries(),
    onError: showError,
  });
}
