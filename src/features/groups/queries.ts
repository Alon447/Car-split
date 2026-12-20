import { useMutation, useQuery } from "@tanstack/react-query";
import { removeAvatar, uploadAvatar } from "@/lib/avatars";
import { maybe, queryClient, queryKeys, showError, unwrap } from "@/lib/query";
import { supabase, type Group, type Role } from "@/lib/supabase";

/** The groups you're in, with your role and color in each. */
export function useMyGroups(userId: string | undefined) {
  return useQuery({
    queryKey: [...queryKeys.groups, userId],
    enabled: !!userId,
    queryFn: async (): Promise<Group[]> => {
      const rows = unwrap(
        await supabase.from("group_members").select("role, color, groups(id, name, avatar_path)").eq("profile_id", userId!),
      );
      return rows
        .flatMap((r) =>
          r.groups
            ? [{ id: r.groups.id, name: r.groups.name, role: r.role as Role, color: r.color, avatarPath: r.groups.avatar_path }]
            : [],
        )
        .sort((a, b) => a.name.localeCompare(b.name));
    },
  });
}

export function useCreateGroup() {
  return useMutation({
    mutationFn: async (name: string) => unwrap(await supabase.rpc("create_group", { p_name: name.trim() })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.groups }),
    onError: showError,
  });
}

/**
 * Rename a group and change its photo (admins). `photo`: a new file, `null` to remove it,
 * or leave it out to keep the current one (`oldPhotoPath`).
 */
export function useSaveGroup() {
  return useMutation({
    mutationFn: async (input: { id: string; name: string; photo?: File | null; oldPhotoPath?: string | null }) => {
      const row: { name: string; avatar_path?: string | null } = { name: input.name.trim() };
      if (input.photo !== undefined) {
        row.avatar_path = input.photo ? await uploadAvatar(`groups/${input.id}`, input.photo) : null;
      }
      const { error } = await supabase.from("groups").update(row).eq("id", input.id);
      if (error) {
        await removeAvatar(row.avatar_path);
        throw error;
      }
      if (input.photo !== undefined) await removeAvatar(input.oldPhotoPath);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.groups }),
    onError: showError,
  });
}

export function useDeleteGroup() {
  return useMutation({
    mutationFn: async (id: string) => unwrap(await supabase.from("groups").delete().eq("id", id)),
    onSuccess: () => queryClient.invalidateQueries(),
    onError: showError,
  });
}

// ---------------------------------------------------------------- invites

export interface Invite {
  token: string;
  expires_at: string;
}

/** The group's live invite link, if any (admins only, RLS). */
export function useInvite(groupId: string, enabled: boolean) {
  return useQuery({
    queryKey: [...queryKeys.invite, groupId],
    enabled,
    queryFn: async (): Promise<Invite | null> =>
      maybe(
        await supabase
          .from("group_invites")
          .select("token, expires_at")
          .eq("group_id", groupId)
          .is("revoked_at", null)
          .gt("expires_at", new Date().toISOString())
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
      ),
  });
}

/** A new link; the old one stops working. */
export function useCreateInvite() {
  return useMutation({
    mutationFn: async (groupId: string) =>
      unwrap(await supabase.rpc("create_invite", { p_group_id: groupId })) as unknown as Invite,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.invite }),
    onError: showError,
  });
}

export const inviteUrl = (token: string) => `${window.location.origin}/join/${token}`;

export interface InviteInfo {
  group_id: string;
  group_name: string;
  inviter: string | null;
  valid: boolean;
  is_member: boolean;
}

export function useInviteInfo(token: string) {
  return useQuery({
    queryKey: [...queryKeys.invite, "info", token],
    queryFn: async () => unwrap(await supabase.rpc("invite_info", { p_token: token })) as unknown as InviteInfo | null,
  });
}

export function useJoinGroup() {
  return useMutation({
    mutationFn: async (token: string) => unwrap(await supabase.rpc("join_group", { p_token: token })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.groups }),
    onError: showError,
  });
}

/** Pulls the token out of a pasted invite link (or a bare token). */
export function tokenFromLink(text: string): string | null {
  const match = text.trim().match(/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i);
  return match ? match[1].toLowerCase() : null;
}
