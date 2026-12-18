import type { ReactNode } from "react";
import { cx } from "@/utils/cx";

/**
 * The one "pick an option" control in the app (days, times, lengths, weekdays, filters).
 * Selected = accent border + tint + accent text; the state is also exposed as
 * aria-pressed, so it isn't shown by color alone (WCAG 1.4.1, 4.1.2).
 */
export function ChoiceChip({ active, onClick, children, className }: { active: boolean; onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cx(
        "tap flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-full border px-3 text-body-medium outline-none transition-colors",
        "focus-visible:ring-2 focus-visible:ring-border-focus-ring",
        active
          ? "border-accent-500 bg-pill-tab-blue-selected-background text-text-accent"
          : "border-border-button-default bg-background-primary-default text-text-secondary hover:border-border-button-hover hover:text-text-primary",
        "has-[span[role=img]]:ps-1",
        className,
      )}
    >
      {children}
    </button>
  );
}
