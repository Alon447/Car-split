import { createContext, useContext, useState, type ReactNode } from "react";
import { useCurrentUser } from "@/features/people/CurrentUser";
import type { Group, Profile } from "@/lib/supabase";

/**
 * The group the app is showing. Everything (cars, bookings, people) is scoped to it.
 * The last group used is remembered on this device.
 */
interface CurrentGroup {
  group: Group;
  groups: Group[];
  switchTo: (groupId: string) => void;
}

const STORAGE_KEY = "car-split.group";
const CurrentGroupContext = createContext<CurrentGroup | null>(null);

/** Open this group next time the app shows groups (e.g. right after joining). */
export function rememberGroup(groupId: string) {
  localStorage.setItem(STORAGE_KEY, groupId);
}

export function GroupProvider({ groups, children }: { groups: Group[]; children: ReactNode }) {
  const [chosen, setChosen] = useState(() => localStorage.getItem(STORAGE_KEY));
  const group = groups.find((g) => g.id === chosen) ?? groups[0];
  const switchTo = (groupId: string) => {
    rememberGroup(groupId);
    setChosen(groupId);
  };
  return <CurrentGroupContext.Provider value={{ group, groups, switchTo }}>{children}</CurrentGroupContext.Provider>;
}

export function useGroup(): CurrentGroup {
  const value = useContext(CurrentGroupContext);
  if (!value) throw new Error("useGroup must be used inside GroupProvider");
  return value;
}

export const useGroupId = () => useGroup().group.id;

/** You, in the current group (your role and color there). Only below the AppShell guard. */
export function useMe(): Profile {
  const { profile } = useCurrentUser();
  const { group } = useGroup();
  if (!profile) throw new Error("No current user");
  return { id: profile.id, name: profile.name, role: group.role, color: group.color, avatarPath: profile.avatar_path, emoji: profile.emoji };
}
