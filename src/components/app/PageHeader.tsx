import type { ReactNode } from "react";
import { Link } from "react-router";
import { UserAvatar } from "@/components/app/UserAvatar";
import { useMe } from "@/features/groups/CurrentGroup";

interface PageHeaderProps {
  title: ReactNode;
  /** Extra controls next to the title (date navigation, toggles). */
  actions?: ReactNode;
  /** Replaces the avatar on the start side, e.g. a back button. */
  leading?: ReactNode;
}

/** Page title row. On phones it also shows your avatar, linking to Settings. */
export function PageHeader({ title, actions, leading }: PageHeaderProps) {
  const me = useMe();
  return (
    <header className="flex min-h-14 items-center gap-3 py-3">
      {leading}
      <h1 className="min-w-0 flex-1 truncate text-title-2-semibold text-text-primary">{title}</h1>
      {actions}
      <Link to="/settings" aria-label={me.name} className="tap grid place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring md:hidden">
        <UserAvatar name={me.name} color={me.color} size="md" />
      </Link>
    </header>
  );
}
