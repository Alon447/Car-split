import { useMutation, useQuery } from "@tanstack/react-query";
import { queryClient, queryKeys, showError, unwrap } from "@/lib/query";
import { supabase, type Profile } from "@/lib/supabase";

export function useProfiles() {
  return useQuery({
    queryKey: queryKeys.profiles,
    queryFn: async () => unwrap(await supabase.from("profiles").select("*").order("created_at")),
  });
}

/** Look up people by id, for showing names and avatars next to bookings. */
export function useProfileMap(): Map<string, Profile> {
  const { data } = useProfiles();
  return new Map((data ?? []).map((p) => [p.id, p]));
}

export function useSaveProfile() {
  return useMutation({
    mutationFn: async (input: { id?: string; name: string; color: number }): Promise<Profile> => {
      const row = { name: input.name.trim(), color: input.color };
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
