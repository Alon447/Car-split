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
        await supabase.from("group_members").select("role, color, joined_at, profiles(id, name, avatar_path)").eq("group_id", groupId),
      );
      return rows
        .sort((a, b) => a.joined_at.localeCompare(b.joined_at) || (a.profiles?.name ?? "").localeCompare(b.profiles?.name ?? ""))
        .flatMap((r) =>
          r.profiles
            ? [{ id: r.profiles.id, name: r.profiles.name, role: r.role as Role, color: r.color, avatarPath: r.profiles.avatar_path }]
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

/** Your name, the same in every group. */
export function useSaveName() {
  return useMutation({
    mutationFn: async ({ id, name }: { id: string; name: string }) =>
      unwrap(await supabase.from("profiles").update({ name: name.trim() }).eq("id", id)),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.me }),
        queryClient.invalidateQueries({ queryKey: queryKeys.profiles }),
      ]),
    onError: showError,
  });
}

/**
 * A person's photo, the same in every group: your own, or (admins) someone in your group.
 * `file: null` removes it.
 */
export function useSavePhoto() {
  return useMutation({
    mutationFn: async ({ id, file, oldPath }: { id: string; file: File | null; oldPath: string | null }) => {
      const path = file ? await uploadAvatar(`users/${id}`, file) : null;
      // The RPC accepts null to clear; the generated type only says string.
      const { error } = await supabase.rpc("set_member_avatar", { p_profile: id, p_path: path as string });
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
