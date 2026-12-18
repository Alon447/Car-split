import { useMutation, useQuery } from "@tanstack/react-query";
import { useGroupId } from "@/features/groups/CurrentGroup";
import { queryClient, queryKeys, showError, unwrap } from "@/lib/query";
import { supabase } from "@/lib/supabase";

/** The current group's cars. */
export function useCars() {
  const groupId = useGroupId();
  return useQuery({
    queryKey: [...queryKeys.cars, groupId],
    queryFn: async () =>
      unwrap(
        await supabase.from("cars").select("*").eq("group_id", groupId).eq("is_active", true).order("created_at").order("name"),
      ),
  });
}

export function useSaveCar() {
  const groupId = useGroupId();
  return useMutation({
    mutationFn: async (input: { id?: string; name: string; plate: string }) => {
      const row = { name: input.name.trim(), plate: input.plate.trim() || null };
      return input.id
        ? unwrap(await supabase.from("cars").update(row).eq("id", input.id))
        : unwrap(await supabase.from("cars").insert({ ...row, group_id: groupId }));
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.cars }),
    onError: showError,
  });
}

export function useUpdateCarNotes() {
  return useMutation({
    mutationFn: async ({ id, notes }: { id: string; notes: string }) =>
      unwrap(await supabase.from("cars").update({ notes: notes.trim() || null }).eq("id", id)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.cars }),
    onError: showError,
  });
}

export function useArchiveCar() {
  return useMutation({
    mutationFn: async (id: string) => unwrap(await supabase.rpc("archive_car", { p_car_id: id })),
    onSuccess: () => queryClient.invalidateQueries(),
    onError: showError,
  });
}
