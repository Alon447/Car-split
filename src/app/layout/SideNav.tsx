import { NavLink } from "react-router";
import { useTranslation } from "react-i18next";
import { UserAvatar } from "@/components/app/UserAvatar";
import { useMe } from "@/features/people/CurrentUser";
import { cx } from "@/utils/cx";
import { NAV_ITEMS } from "./navItems";

/** Desktop navigation (lg and up). */
export function SideNav() {
  const { t } = useTranslation();
  const me = useMe();
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-6 border-e border-separator-border bg-background-primary-default p-4 lg:flex">
      <div className="flex items-center gap-2 px-2 pt-1">
        <img src="/icon.svg" alt="" className="size-7" />
        <span className="text-headline-semibold text-text-primary">{t("app.name")}</span>
      </div>
      <nav aria-label="Main" className="flex flex-col gap-1">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cx(
                "flex h-9 items-center gap-2 rounded-2lg px-2 text-body-medium outline-none",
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
                  <Icon className="size-5" aria-hidden />
                  {t(item.label)}
                </>
              );
            }}
          </NavLink>
        ))}
      </nav>
      <NavLink
        to="/settings"
        className="mt-auto flex items-center gap-2 rounded-2lg p-2 outline-none hover:bg-background-secondary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
      >
        <UserAvatar name={me.name} color={me.color} size="md" />
        <span className="truncate text-body-medium text-text-primary">{me.name}</span>
      </NavLink>
    </aside>
  );
}
