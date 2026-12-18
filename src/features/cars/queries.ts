import { useMutation, useQuery } from "@tanstack/react-query";
import { queryClient, queryKeys, showError, unwrap } from "@/lib/query";
import { supabase } from "@/lib/supabase";

export function useCars() {
  return useQuery({
    queryKey: queryKeys.cars,
    queryFn: async () =>
      unwrap(await supabase.from("cars").select("*").eq("is_active", true).order("created_at")),
  });
}

export function useSaveCar() {
  return useMutation({
    mutationFn: async (input: { id?: string; name: string; plate: string; color: number }) => {
      const row = { name: input.name.trim(), plate: input.plate.trim() || null, color: input.color };
      return input.id
        ? unwrap(await supabase.from("cars").update(row).eq("id", input.id))
        : unwrap(await supabase.from("cars").insert(row));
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
