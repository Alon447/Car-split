import { useMutation, useQuery } from "@tanstack/react-query";
import { useGroupId } from "@/features/groups/CurrentGroup";
import { removeAvatar, uploadAvatar } from "@/lib/avatars";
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

/**
 * Add or edit a car (admins). `photo`: a new file, `null` to remove it, or leave it out
 * to keep the current one (`oldPhotoPath`). `emoji` (null = initials) and `emojiColor`
 * (background tint 1..6) are always saved.
 */
export function useSaveCar() {
  const groupId = useGroupId();
  return useMutation({
    mutationFn: async (input: {
      id?: string;
      name: string;
      photo?: File | null;
      oldPhotoPath?: string | null;
      emoji: string | null;
      emojiColor: number;
    }) => {
      const row: { name: string; emoji: string | null; emoji_color: number; avatar_path?: string | null } = {
        name: input.name.trim(),
        emoji: input.emoji,
        emoji_color: input.emojiColor,
      };
      if (input.photo !== undefined) {
        row.avatar_path = input.photo ? await uploadAvatar(`cars/${groupId}`, input.photo) : null;
      }
      const { error } = input.id
        ? await supabase.from("cars").update(row).eq("id", input.id)
        : await supabase.from("cars").insert({ ...row, group_id: groupId });
      if (error) {
        await removeAvatar(row.avatar_path);
        throw error;
      }
      if (input.photo !== undefined) await removeAvatar(input.oldPhotoPath);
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
