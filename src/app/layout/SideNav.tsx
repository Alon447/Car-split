import { NavLink } from "react-router";
import { useTranslation } from "react-i18next";
import { RiAddLine } from "@remixicon/react";
import { Button } from "@/components/base/buttons/button";
import { UserAvatar } from "@/components/app/UserAvatar";
import { useSheet } from "@/features/bookings/sheets";
import { useMe } from "@/features/groups/CurrentGroup";
import { GroupSwitcher } from "@/features/groups/GroupSwitcher";
import { cx } from "@/utils/cx";
import { NAV_ITEMS } from "./navItems";

/**
 * Navigation for wider windows (Material 3 window sizes, see guidelines.md):
 *   md (tablet)  a narrow rail, icon over label
 *   lg (desktop) a sidebar, icon beside label
 * Phones use BottomTabs instead. "New booking" lives here, at the top, instead of a floating button.
 */
export function SideNav() {
  const { t } = useTranslation();
  const me = useMe();
  const { open } = useSheet();
  return (
    <aside className="sticky top-0 hidden h-dvh w-20 shrink-0 flex-col items-center gap-6 border-e border-separator-border bg-background-primary-default px-2 py-4 md:flex lg:w-60 lg:items-stretch lg:px-4">
      <div className="flex items-center gap-2 lg:px-2 lg:pt-1">
        <img src="/logo.png" alt="" className="size-8 lg:size-7" />
        <span className="hidden text-headline-semibold text-text-primary lg:inline">{t("app.name")}</span>
      </div>
      <GroupSwitcher className="-my-3 hidden self-start lg:inline-flex" />

      <Button leadingIcon={RiAddLine} onClick={() => open({ kind: "book" })} className="hidden w-full lg:inline-flex">
        {t("nav.book")}
      </Button>
      <Button iconOnly leadingIcon={RiAddLine} aria-label={t("nav.book")} onClick={() => open({ kind: "book" })} className="lg:hidden" />

      <nav aria-label="Main" className="flex w-full flex-col gap-1">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cx(
                "flex flex-col items-center gap-1 rounded-2lg px-1 py-2 text-caption-1-medium outline-none",
                "lg:h-9 lg:flex-row lg:gap-2 lg:px-2 lg:py-0 lg:text-body-medium",
                "focus-visible:ring-2 focus-visible:ring-border-focus-ring",
                isActive
                  ? "bg-pill-tab-blue-selected-background text-text-accent"
                  : "text-text-secondary hover:bg-background-secondary-hover hover:text-text-primary",
              )
            }
          >
            {({ isActive }) => {
              const Icon = isActive ? item.activeIcon : item.icon;
              return (
                <>
                  <Icon className="size-5 shrink-0" aria-hidden />
                  <span className="max-w-full text-center leading-tight lg:truncate lg:text-start">{t(item.label)}</span>
                </>
              );
            }}
          </NavLink>
        ))}
      </nav>

      <NavLink
        to="/settings"
        aria-label={me.name}
        className="mt-auto flex items-center gap-2 rounded-2lg p-2 outline-none hover:bg-background-secondary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
      >
        <UserAvatar name={me.name} color={me.color} photo={me.avatarPath} emoji={me.emoji} size="md" />
        <span className="hidden truncate text-body-medium text-text-primary lg:inline">{me.name}</span>
      </NavLink>
    </aside>
  );
}
