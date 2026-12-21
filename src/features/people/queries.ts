import { useMutation, useQuery } from "@tanstack/react-query";
import { useGroupId } from "@/features/groups/CurrentGroup";
import { removeAvatar, uploadAvatar } from "@/lib/avatars";
import { queryClient, queryKeys, showError, unwrap } from "@/lib/query";
import { supabase, type Profile, type Role } from "@/lib/supabase";

/** Everyone in the current group, in the order they joined. */
export function useProfiles() {
  const groupId = useGroupId();
  return useQuery({
    queryKey: [...queryKeys.profiles, groupId],
    queryFn: async (): Promise<Profile[]> => {
      const rows = unwrap(
        await supabase.from("group_members").select("role, color, joined_at, profiles(id, name, avatar_path, emoji)").eq("group_id", groupId),
      );
      return rows
        .sort((a, b) => a.joined_at.localeCompare(b.joined_at) || (a.profiles?.name ?? "").localeCompare(b.profiles?.name ?? ""))
        .flatMap((r) =>
          r.profiles
            ? [
                {
                  id: r.profiles.id,
                  name: r.profiles.name,
                  role: r.role as Role,
                  color: r.color,
                  avatarPath: r.profiles.avatar_path,
                  emoji: r.profiles.emoji,
                },
              ]
            : [],
        );
    },
  });
}

/** Look up people by id, for showing names and avatars next to bookings. */
export function useProfileMap(): Map<string, Profile> {
  const { data } = useProfiles();
  return new Map((data ?? []).map((p) => [p.id, p]));
}

/** Your name and emoji (null = your initial), the same in every group. */
export function useSaveProfile() {
  return useMutation({
    mutationFn: async ({ id, name, emoji }: { id: string; name: string; emoji: string | null }) =>
      unwrap(await supabase.from("profiles").update({ name: name.trim(), emoji }).eq("id", id)),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.me }),
        queryClient.invalidateQueries({ queryKey: queryKeys.profiles }),
      ]),
    onError: showError,
  });
}

/** Your photo, the same in every group. Only you can change it. `file: null` removes it. */
export function useSaveMyPhoto() {
  return useMutation({
    mutationFn: async ({ id, file, oldPath }: { id: string; file: File | null; oldPath: string | null }) => {
      const path = file ? await uploadAvatar(`users/${id}`, file) : null;
      const { error } = await supabase.from("profiles").update({ avatar_path: path }).eq("id", id);
      if (error) {
        await removeAvatar(path);
        throw error;
      }
      await removeAvatar(oldPath);
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.me }),
        queryClient.invalidateQueries({ queryKey: queryKeys.profiles }),
      ]),
    onError: showError,
  });
}

/** A member's color (theirs or an admin's choice) or role (admins). */
export function useUpdateMember() {
  return useMutation({
    mutationFn: async ({ groupId, profileId, ...patch }: { groupId: string; profileId: string; role?: Role; color?: number }) =>
      unwrap(await supabase.from("group_members").update(patch).eq("group_id", groupId).eq("profile_id", profileId)),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.profiles }),
        queryClient.invalidateQueries({ queryKey: queryKeys.groups }),
      ]),
    onError: showError,
  });
}

/** Remove someone from the group, or leave it yourself. Their upcoming bookings there go too. */
export function useRemoveMember() {
  return useMutation({
    mutationFn: async ({ groupId, profileId }: { groupId: string; profileId: string }) =>
      unwrap(await supabase.from("group_members").delete().eq("group_id", groupId).eq("profile_id", profileId)),
    onSuccess: () => queryClient.invalidateQueries(),
    onError: showError,
  });
}
