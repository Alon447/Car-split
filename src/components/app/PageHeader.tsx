import type { ReactNode } from "react";
import { Link } from "react-router";
import { UserAvatar } from "@/components/app/UserAvatar";
import { useMe } from "@/features/groups/CurrentGroup";

interface PageHeaderProps {
  title: ReactNode;
  /** A second line under the title (group switcher, date). */
  subtitle?: ReactNode;
  /** Extra controls next to the title (date navigation, toggles). */
  actions?: ReactNode;
  /** Replaces the avatar on the start side, e.g. a back button. */
  leading?: ReactNode;
}

/**
 * Page title row, the same on every page: title (+ subtitle), actions at the end,
 * and on phones your avatar, linking to Settings. Always the first child of <Page>.
 */
export function PageHeader({ title, subtitle, actions, leading }: PageHeaderProps) {
  const me = useMe();
  return (
    <header className="mb-5 flex flex-col gap-1 pt-3">
      <div className="flex min-h-11 items-center gap-3">
        {leading}
        <h1 className="min-w-0 flex-1 truncate text-title-2-semibold text-text-primary">{title}</h1>
        {actions}
        <Link to="/settings" aria-label={me.name} className="tap grid place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring md:hidden">
          <UserAvatar name={me.name} color={me.color} photo={me.avatarPath} emoji={me.emoji} size="md" />
        </Link>
      </div>
      {subtitle ? <div className="flex min-w-0 flex-wrap items-center gap-x-2 text-body-regular text-text-secondary">{subtitle}</div> : null}
    </header>
  );
}
