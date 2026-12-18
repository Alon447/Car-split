import { NavLink } from "react-router";
import { useTranslation } from "react-i18next";
import { cx } from "@/utils/cx";
import { NAV_ITEMS } from "./navItems";

/** Phone navigation, fixed to the bottom of the screen. */
export function BottomTabs() {
  const { t } = useTranslation();
  return (
    <nav
      aria-label="Main"
      className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-separator-border bg-background-primary-default md:hidden"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-4">
        {NAV_ITEMS.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cx(
                  "flex h-16 flex-col items-center justify-center gap-1 text-caption-1-medium outline-none",
                  "focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-border-focus-ring",
                  isActive ? "text-text-accent" : "text-text-secondary",
                )
              }
            >
              {({ isActive }) => {
                const Icon = isActive ? item.activeIcon : item.icon;
                return (
                  <>
                    <Icon className="size-6" aria-hidden />
                    <span>{t(item.label)}</span>
                  </>
                );
              }}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
